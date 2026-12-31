using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;
using static VortexSaude.Api.Domain.Rules;

namespace VortexSaude.Api.Domain;

public sealed record BookInput(string AgendaId, string Time, string PatientId)
{
    public string? Role { get; init; }
    public string? By { get; init; }
    public bool Encaixe { get; init; }
    public string? OriginUnitId { get; init; }
    public string? ProcedureCode { get; init; }
    public int? Priority { get; init; }
    public int? Span { get; init; }
    public int? Qty { get; init; }
    public string? ReasonId { get; init; }
    public string? UserGroupId { get; init; }
    public string? RiskLevel { get; init; }
    public string? EsusLocal { get; init; }
    public string? AgreementId { get; init; }
    public string? AccessUnitId { get; init; }
    public bool Override { get; init; }
}

public sealed record AgendaData(Agendum Agenda, List<Appointment> Appointments, List<AgendaReserve> Reserves);
public sealed record BookCheck(List<string> Blocks, List<string> Warns, AgendaData? Data);
public sealed record BookResult(bool Ok, List<string> Errors, List<string> Warns, Appointment? Appointment = null, bool NeedsAuth = false);
public sealed record Agreed(string? Error, Agreement? Agreement, double Total);

/// <summary>Validação, marcação e cancelamento de agendamentos com todas as regras.</summary>
public static partial class Booking
{
    private static readonly string[] InternalRoles = ["ADMIN", "GESTOR", "RECEPCAO", "MEDICO", "ENFERMEIRO", "DENTISTA"];
    private static readonly string[] Risks = ["NENHUM", "HABITUAL", "INTERMEDIARIO", "ALTO"];
    public static readonly string[] EsusDefault = ["UBS", "Unidade móvel", "Domicílio", "Escola/Creche", "Associação/Entidade", "CAPS", "Unidade prisional", "Rua", "Outros"];

    private static bool IsExam(Procedure? p) => p is not null && (p.Kind == "EXAME" || p.Kind == "PROCEDIMENTO");
    private static string Money(double v) => v.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture);

    private static int AgeAt(DateTime birth, DateTime on)
    {
        var age = on.Year - birth.Year;
        if (on.Month < birth.Month || (on.Month == birth.Month && on.Day < birth.Day)) age--;
        return age;
    }

    public static async Task<AgendaData?> LoadAsync(SaudeDb db, string agendaId)
    {
        var a = await db.Agenda.FirstOrDefaultAsync(x => x.Id == agendaId);
        if (a is null) return null;
        var appointments = await db.Appointments.Where(x => x.AgendaId == agendaId).ToListAsync();
        var reserves = await db.AgendaReserves.Include(r => r.Reason).Where(r => r.AgendaId == agendaId).ToListAsync();
        return new(a, appointments, reserves);
    }

    public static async Task<BookCheck> ValidateAsync(SaudeDb db, BookInput inp)
    {
        var blocks = new List<string>();
        var warns = new List<string>();
        var data = await LoadAsync(db, inp.AgendaId);
        if (data is null) { blocks.Add("Agenda inexistente."); return new(blocks, warns, null); }
        var a = data.Agenda;
        var patient = await db.Patients.FirstOrDefaultAsync(p => p.Id == inp.PatientId);
        if (patient is null) blocks.Add("Paciente não encontrado.");
        if (a.Status == "BLOQUEADA") blocks.Add("Agenda bloqueada.");
        var holiday = await db.HolidayForAsync(a.Date, a.UnitId, "AGENDAMENTO", a.IgnoreHoliday);
        var encaixeFree = inp.Encaixe && await db.SettingAsync("agenda.encaixeBlock", "BLOQUEAR") == "LIVRE";
        if (holiday is not null && !encaixeFree) blocks.Add($"Dia bloqueado por feriado: {holiday.Description}.");
        var block = await db.BlockForAsync(a, inp.Time);
        if (block is not null && !encaixeFree) blocks.Add($"Agenda bloqueada ({block.Reason}){(string.IsNullOrEmpty(block.TimeFrom) ? "" : $" das {block.TimeFrom} às {block.TimeTo}")}.");
        var times = SlotTimes(a.StartTime, a.Slots, a.IntervalMin);
        if (!inp.Encaixe && !times.Contains(inp.Time)) blocks.Add("Horário inexistente nesta agenda.");
        var occupied = data.Appointments.Where(x => x.Status != "CANCELADO").ToList();
        var reserve = data.Reserves.FirstOrDefault(r => r.Time == inp.Time);
        if (reserve is not null)
        {
            var allowed = Csv(reserve.Roles);
            if (allowed.Length == 0 || inp.Role is null || !allowed.Contains(inp.Role)) blocks.Add($"Vaga reservada ({reserve.Reason.Name}) — perfil sem permissão para ocupá-la.");
        }
        if (a.InternalOnly && !InternalRoles.Contains(inp.Role ?? "")) blocks.Add("Vagas de uso interno do estabelecimento: perfil sem permissão.");
        if (!string.IsNullOrEmpty(a.RestrictRoles) && inp.Role is not null && !Csv(a.RestrictRoles).Contains(inp.Role)) blocks.Add("Horário restrito a outro perfil de usuário.");
        if (!string.IsNullOrEmpty(a.RestrictOrigin) && (string.IsNullOrEmpty(inp.OriginUnitId) || !Csv(a.RestrictOrigin).Contains(inp.OriginUnitId))) blocks.Add("Agenda restrita às unidades de origem autorizadas.");
        if (a.MaxDaysAhead is { } max && a.Date > Format.Now.AddDays(max)) blocks.Add($"Prazo máximo de {max} dia(s) para agendamento excedido.");
        else
        {
            var global = await db.SettingNumAsync("agenda.maxDaysAhead", 0);
            if (global > 0 && a.Date > Format.Now.AddDays(global)) blocks.Add($"Prazo máximo global de {global} dia(s) para agendamento excedido.");
        }
        var dayStart = a.Date.Date;
        var dayEnd = dayStart.AddDays(1);
        if (patient is not null)
        {
            var age = AgeAt(patient.BirthDate, a.Date);
            if (a.MinAge is { } min && age < min) blocks.Add($"Idade do paciente ({age}) abaixo do mínimo da agenda ({min}).");
            if (a.MaxAge is { } maxAge && age > maxAge) blocks.Add($"Idade do paciente ({age}) acima do máximo da agenda ({maxAge}).");
            if (!string.IsNullOrEmpty(inp.ProcedureCode))
            {
                var pr = await db.Procedures.AsNoTracking().FirstOrDefaultAsync(p => p.Code == inp.ProcedureCode);
                if (pr?.MinAge is { } prMin && age < prMin) blocks.Add($"Idade incompatível com o procedimento (mínimo {prMin}).");
                if (pr?.MaxAge is { } prMax && age > prMax) blocks.Add($"Idade incompatível com o procedimento (máximo {prMax}).");
                if (!await db.UnitAllowsProcedureAsync(a.UnitId, inp.ProcedureCode)) blocks.Add("Procedimento não habilitado para a unidade de atendimento.");
                if (!string.IsNullOrEmpty(pr?.Sex) && !string.IsNullOrEmpty(patient.Sex) && pr.Sex != patient.Sex) blocks.Add("Sexo do paciente incompatível com o procedimento.");
            }
            var openLists = await db.WaitlistEntries.CountAsync(w => w.PatientId == inp.PatientId && (w.Status == "AGUARDANDO" || w.Status == "REGULADO") && w.SpecialtyId == a.SpecialtyId);
            if (openLists > 0) warns.Add($"O paciente possui {openLists} lista(s) de espera em aberto nesta especialidade.");
            if (occupied.Any(x => x.PatientId == inp.PatientId)) blocks.Add("O paciente já possui agendamento nesta agenda.");
            var sameDay = await db.Appointments.CountAsync(x => x.PatientId == inp.PatientId && Active.Contains(x.Status) && x.Date >= dayStart && x.Date < dayEnd && x.AgendaId != a.Id);
            if (sameDay > 0) warns.Add($"O paciente já tem {sameDay} outro(s) agendamento(s) neste dia.");
        }
        if (inp.Encaixe)
        {
            if (!a.AllowEncaixe) blocks.Add("Esta agenda não admite encaixes.");
            var n = occupied.Count(x => x.IsEncaixe);
            if (a.EncaixeLimited && n >= a.EncaixeLimit) blocks.Add($"Limite de encaixes da agenda atingido ({n}/{a.EncaixeLimit}).");
        }
        else
        {
            var span = inp.Span ?? 1;
            if (span < 1 || span > 6) blocks.Add("Quantidade de vagas do agendamento inválida (1 a 6).");
            else
            {
                var covered = Covered(times, occupied.Where(x => !x.IsEncaixe));
                var i = times.IndexOf(inp.Time);
                var need = i < 0 ? [inp.Time] : times.Skip(i).Take(span).ToList();
                if (i >= 0 && need.Count < span) blocks.Add($"O agendamento ocupa {span} vagas, mas a agenda termina antes.");
                else if (need.Any(covered.Contains)) blocks.Add(span > 1 ? $"Uma das {span} vagas necessárias já está ocupada." : "Este horário já está ocupado.");
            }
        }
        // retorno: exige consulta da especialidade no período parametrizado
        if (a.SlotType == "RETORNO" && patient is not null)
        {
            var days = await db.SettingNumAsync("agenda.returnDays", 0);
            if (days > 0)
            {
                var since = dayStart.AddDays(-days);
                var prior = await db.Appointments.AnyAsync(x => x.PatientId == inp.PatientId && x.SpecialtyId == a.SpecialtyId && Active.Contains(x.Status) && x.Date >= since && x.Date < dayEnd && (x.AgendaId == null || x.AgendaId != a.Id));
                if (!prior) blocks.Add($"Retorno bloqueado: o paciente não tem consulta nesta especialidade nos {days} dia(s) anteriores à data.");
            }
        }
        // cotas (por especialidade + profissional + semanal + extras)
        var month = a.Date.Month();
        var quotas = await db.Quota.AsNoTracking().Where(q => q.SpecialtyId == a.SpecialtyId && q.Month == month && q.Status == "ATIVA" && (q.ProfessionalId == null || q.ProfessionalId == a.ProfessionalId)).ToListAsync();
        foreach (var q in quotas)
        {
            var cap = q.LimitQty + q.ExtraQty;
            var label = q.Label ?? "mensal";
            if (q.UsedQty >= cap) blocks.Add($"Cota {label} esgotada ({q.UsedQty}/{cap}).");
            else if (q.UsedQty >= cap * 0.9) warns.Add($"Cota {label} próxima do limite ({q.UsedQty}/{cap}).");
            if (q.WeeklyLimit is { } weekly)
            {
                var from = a.Date.AddDays(-(((int)a.Date.DayOfWeek + 6) % 7)).Date;
                var to = from.AddDays(7);
                var used = await db.Appointments.CountAsync(x => x.SpecialtyId == a.SpecialtyId && Active.Contains(x.Status) && x.Date >= from && x.Date < to
                    && (q.ProfessionalId == null || (x.Agenda != null && x.Agenda.ProfessionalId == q.ProfessionalId)));
                if (used >= weekly) blocks.Add($"Limite semanal da cota atingido ({used}/{weekly}).");
            }
        }
        if (await db.SettingAsync("agenda.cid", "NAO") == "OBRIGATORIO") blocks.Add("Informe ao menos um CID para o agendamento (exigência parametrizada).");
        if (await db.SettingNumAsync("agenda.blockDental", 0) == 1)
        {
            var sp = await db.Specialties.AsNoTracking().FirstOrDefaultAsync(s => s.Id == a.SpecialtyId);
            var dental = sp is not null && ((sp.Cbo ?? "").StartsWith("2232") || sp.Name.Contains("odont", StringComparison.OrdinalIgnoreCase));
            var roles = Csv(await db.SettingAsync("agenda.dentalRoles", "DENTISTA"));
            if (dental && !(inp.Role is not null && roles.Contains(inp.Role))) blocks.Add("Especialidade odontológica: seleção não liberada para o perfil neste agendamento.");
        }
        if (patient is not null)
        {
            var today = Format.Now.Date;
            var future = await db.Appointments.AsNoTracking().Where(x => x.PatientId == inp.PatientId && Active.Contains(x.Status) && x.Date >= today && (x.AgendaId == null || x.AgendaId != a.Id)).OrderBy(x => x.Date).Take(3).ToListAsync();
            if (future.Count > 0) warns.Add($"O paciente tem outros agendamentos: {string.Join(", ", future.Select(x => $"{x.Date:dd'/'MM'/'yyyy} {x.Time}"))}.");
            var requests = await db.SchedRequests.CountAsync(x => x.PatientId == inp.PatientId && x.Status == "ABERTA");
            if (requests > 0) warns.Add($"O paciente tem {requests} solicitação(ões) de agendamento em aberto.");
        }
        // disponibilidade financeira: cotas, limite de gastos, contratos e PPI (parametrizável)
        var fundsMode = await db.SettingAsync("agenda.funds", "IGNORAR");
        var fundsEncaixe = await db.SettingNumAsync("agenda.fundsEncaixe", 0) == 1;
        if (fundsMode != "IGNORAR" || (inp.Encaixe && fundsEncaixe))
        {
            foreach (var (source, label) in await ExhaustedFundsAsync(db, a.Date, inp.ProcedureCode, a.SpecialtyId, inp.OriginUnitId))
            {
                var message = $"Cota física/financeira indisponível — {label} ({source}).";
                var hard = inp.Encaixe ? a.EncaixeLimited && (fundsEncaixe || fundsMode == "BLOQUEAR") : fundsMode == "BLOQUEAR";
                (hard ? blocks : warns).Add(message);
            }
        }
        foreach (var m in await ExtraRulesAsync(db, inp, a)) if (!blocks.Contains(m)) blocks.Add(m);
        return new(blocks, warns, data);
    }

    private static async Task<List<(string Source, string Label)>> ExhaustedFundsAsync(SaudeDb db, DateTime date, string? code, string specialtyId, string? origin)
    {
        var proc = string.IsNullOrEmpty(code) ? null : await db.Procedures.AsNoTracking().FirstOrDefaultAsync(p => p.Code == code);
        var price = proc?.Value ?? 0;
        var (year, m, month) = (date.Year, date.Month, date.Month());
        var rows = new List<(string, string)>();
        void Add(string source, string label, double limitQty, double usedQty, double limitValue, double usedValue)
        {
            var exhausted = (limitQty > 0 && Math.Max(0, limitQty - usedQty) < 1) || (limitValue > 0 && Round2(Math.Max(0, limitValue - usedValue)) < price - 1e-9);
            if (exhausted) rows.Add((source, label));
        }
        var quotas = db.Quota.AsNoTracking().Where(q => q.SpecialtyId == specialtyId && q.Month == month && q.Status == "ATIVA");
        if (!string.IsNullOrEmpty(origin)) quotas = quotas.Where(q => q.OriginUnit == origin);
        foreach (var q in await quotas.ToListAsync()) Add("COTA", q.Label ?? "Cota mensal", q.LimitQty + q.ExtraQty, q.UsedQty, q.LimitValue + q.ExtraValue, q.UsedValue);
        if (!string.IsNullOrEmpty(origin))
            foreach (var l in await db.SpendLimits.AsNoTracking().Where(l => l.UnitId == origin && l.Year == year && l.Month == m && l.Status == "ATIVO").ToListAsync())
                Add("LIMITE", $"Limite de gastos{(string.IsNullOrEmpty(l.GroupName) ? "" : $" — {l.GroupName}")}", l.QtyLimit + l.ExtraQty, l.UsedQty, l.ValueLimit + l.ExtraValue, l.UsedValue);
        if (string.IsNullOrEmpty(code)) return rows;
        foreach (var item in await db.ContractItems.AsNoTracking().Where(i => i.Code == code).ToListAsync())
        {
            var c = await db.Contracts.AsNoTracking().FirstOrDefaultAsync(x => x.Id == item.ContractId);
            if (c is null || c.Status != "VIGENTE" || c.ValidUntil < date) continue;
            Add("CONTRATO", $"Contrato {c.Provider}", c.LimitQty, c.UsedQty, c.LimitValue, c.UsedValue);
        }
        var aggregates = (await db.PpiAggregates.AsNoTracking().Where(x => x.Status == "ATIVO").ToListAsync()).Where(x => Csv(x.Codes).Contains(code)).Select(x => x.Id).ToList();
        foreach (var p in await db.Ppis.AsNoTracking().Where(p => p.Year == year && p.Month == m && p.Status == "ATIVO" && (p.ProcedureCode == code || aggregates.Contains(p.AggregateId!))).ToListAsync())
        {
            if (!string.IsNullOrEmpty(p.UnitId) && !string.IsNullOrEmpty(origin) && p.UnitId != origin) continue;
            Add("PPI", $"PPI {p.DestCity}", p.Qty + p.ExtraQty, p.UsedQty, p.Value + p.ExtraValue, p.UsedValue);
        }
        return rows;
    }

    private static bool Applies(SlotRule r, string time) =>
        (string.IsNullOrEmpty(r.Time) && string.IsNullOrEmpty(r.Turn)) || r.Time == time || (!string.IsNullOrEmpty(r.Turn) && r.Turn == TurnOf(time));
    public static string TurnOf(string time) => string.CompareOrdinal(time, "12:00") < 0 ? "MANHA" : string.CompareOrdinal(time, "18:00") < 0 ? "TARDE" : "NOITE";

    private static async Task<List<string>> SlotRuleBlocksAsync(SaudeDb db, BookInput inp, Agendum a)
    {
        var blocks = new List<string>();
        foreach (var r in (await db.SlotRules.AsNoTracking().Where(r => r.AgendaId == a.Id).ToListAsync()).Where(r => Applies(r, inp.Time)))
        {
            if (!string.IsNullOrEmpty(r.ProcedureCodes) || !string.IsNullOrEmpty(r.ProcedureGroupId))
            {
                var allowed = Csv(r.ProcedureCodes).ToHashSet();
                var g = string.IsNullOrEmpty(r.ProcedureGroupId) ? null : await db.ProcedureGroups.AsNoTracking().FirstOrDefaultAsync(x => x.Id == r.ProcedureGroupId);
                if (g is not null)
                {
                    allowed.UnionWith(Csv(g.Codes));
                    if (!string.IsNullOrEmpty(g.Prefix)) allowed.UnionWith(await db.Procedures.Where(p => p.Code.StartsWith(g.Prefix)).Select(p => p.Code).ToListAsync());
                }
                if (string.IsNullOrEmpty(inp.ProcedureCode)) blocks.Add("Este horário só admite procedimentos/exames específicos: informe o procedimento.");
                else if (!allowed.Contains(inp.ProcedureCode)) blocks.Add($"Procedimento/exame não permitido para o horário {inp.Time} desta agenda.");
            }
            if (!string.IsNullOrEmpty(r.Roles) && (inp.Role is null || !Csv(r.Roles).Contains(inp.Role))) blocks.Add("Horário restrito a um grupo de perfis de usuários do sistema.");
            if (!string.IsNullOrEmpty(inp.OriginUnitId))
            {
                if (r.Access == "INTERNO" && inp.OriginUnitId != a.UnitId) blocks.Add("Horário restrito à unidade de saúde de acesso (uso interno).");
                if (r.Access == "EXTERNO" && inp.OriginUnitId == a.UnitId) blocks.Add("Horário restrito a unidades externas.");
                if (!string.IsNullOrEmpty(r.OriginUnits) && !Csv(r.OriginUnits).Contains(inp.OriginUnitId)) blocks.Add("A unidade de origem não tem acesso a este horário.");
                if (!string.IsNullOrEmpty(r.Regions))
                {
                    var u = await db.Units.AsNoTracking().FirstOrDefaultAsync(x => x.Id == inp.OriginUnitId);
                    if (string.IsNullOrEmpty(u?.Region) || !Csv(r.Regions).Contains(u.Region)) blocks.Add("A regional de saúde da unidade de origem não tem acesso a este horário.");
                }
            }
            else if (!string.IsNullOrEmpty(r.OriginUnits) || !string.IsNullOrEmpty(r.Regions)) blocks.Add("Informe a unidade de origem: o horário é restrito por unidade ou regional de saúde.");
            if (!string.IsNullOrEmpty(r.ReasonId))
            {
                var reason = await db.VisitReasons.AsNoTracking().FirstOrDefaultAsync(x => x.Id == r.ReasonId);
                if (string.IsNullOrEmpty(inp.ReasonId)) blocks.Add($"Horário destinado ao motivo \"{reason?.Name}\": informe o motivo de atendimento.");
                else if (inp.ReasonId != r.ReasonId) blocks.Add($"Horário destinado ao motivo \"{reason?.Name}\".");
            }
        }
        return [.. blocks.Distinct()];
    }

    public static async Task<Agreed> ResolveAgreementAsync(SaudeDb db, string? code, string? agreementId, int qty)
    {
        if (string.IsNullOrEmpty(code)) return new(null, null, 0);
        var rows = await db.AgreementProcedures.AsNoTracking().Include(r => r.Agreement).Where(r => r.ProcedureCode == code && r.Agreement.Active).ToListAsync();
        rows = [.. rows.OrderByDescending(r => r.IsDefault).ThenBy(r => r.Agreement.Name, StringComparer.Create(PtBr, false))];
        if (!string.IsNullOrEmpty(agreementId))
        {
            var ag = await db.Agreements.AsNoTracking().FirstOrDefaultAsync(x => x.Id == agreementId);
            if (ag is null || !ag.Active) return new("Convênio inexistente ou inativo.", null, 0);
            var r = rows.FirstOrDefault(x => x.AgreementId == agreementId);
            return r is null ? new($"O convênio {ag.Name} não atende o procedimento informado.", null, 0) : new(null, ag, Round2(r.Value * qty));
        }
        var def = rows.FirstOrDefault(x => x.IsDefault);
        return def is null ? new(null, null, 0) : new(null, def.Agreement, Round2(def.Value * qty));
    }

    public static async Task<List<string>> EsusPlacesAsync(SaudeDb db)
    {
        var off = Csv(await db.SettingAsync("agenda.esusLocais.off"));
        return [.. EsusDefault.Where(x => !off.Contains(x)), .. Csv(await db.SettingAsync("agenda.esusLocais.custom"))];
    }

    /// <summary>Tipos de documento obrigatórios (CBO-S/procedimento) que o usuário ainda não anexou.</summary>
    public static async Task<List<string>> MissingDocsAsync(SaudeDb db, string patientId, string? cbo, string? code)
    {
        var rules = await db.AttachmentRules.AsNoTracking().OrderBy(r => r.Id).ToListAsync();
        var required = rules.Where(r => (!string.IsNullOrEmpty(cbo) && r.Cbo == cbo) || (!string.IsNullOrEmpty(code) && r.ProcedureCode == code))
            .GroupBy(r => r.DocType).Where(g => g.Any(r => r.Required)).Select(g => g.Key).ToList();
        if (required.Count == 0) return [];
        var have = await db.Attachments.Where(x => x.PatientId == patientId).Select(x => x.DocType).ToListAsync();
        return [.. required.Where(d => !have.Contains(d))];
    }

    /// <summary>Regras complementares: horários, motivo, risco, origem, limites, convênio e grupo.</summary>
    private static async Task<List<string>> ExtraRulesAsync(SaudeDb db, BookInput inp, Agendum a)
    {
        var blocks = await SlotRuleBlocksAsync(db, inp, a);
        var pr = string.IsNullOrEmpty(inp.ProcedureCode) ? null : await db.Procedures.AsNoTracking().FirstOrDefaultAsync(p => p.Code == inp.ProcedureCode);
        var exam = IsExam(pr);
        if (!string.IsNullOrEmpty(inp.ReasonId) && !await db.VisitReasons.AnyAsync(r => r.Id == inp.ReasonId && r.Active)) blocks.Add("Motivo de atendimento inexistente ou inativo.");
        if (!string.IsNullOrEmpty(inp.EsusLocal) && !(await EsusPlacesAsync(db)).Contains(inp.EsusLocal)) blocks.Add("Local de atendimento e-SUS inválido ou desativado.");
        var sp = await db.Specialties.AsNoTracking().FirstOrDefaultAsync(s => s.Id == a.SpecialtyId);
        var missing = await MissingDocsAsync(db, inp.PatientId, sp?.Cbo, inp.ProcedureCode);
        if (missing.Count > 0) blocks.Add($"Anexo(s) obrigatório(s) ausente(s) para o usuário: {string.Join(", ", missing)}.");
        var needRisk = await db.SettingNumAsync($"agenda.risk.unit.{a.UnitId}", 0) == 1 || await db.SettingNumAsync($"agenda.risk.prof.{a.ProfessionalId}", 0) == 1;
        if (!string.IsNullOrEmpty(inp.RiskLevel) && !Risks.Contains(inp.RiskLevel)) blocks.Add("Estratificação de risco inválida (NENHUM, HABITUAL, INTERMEDIARIO ou ALTO).");
        else if (needRisk && string.IsNullOrEmpty(inp.RiskLevel)) blocks.Add(exam ? "A unidade de atendimento exige a estratificação de risco para procedimentos e exames." : "A estratificação de risco é exigida neste atendimento (configuração da unidade/profissional).");
        if (await db.SettingAsync("agenda.originPolicy", "QUALQUER") == "PROPRIA" && !string.IsNullOrEmpty(inp.AccessUnitId) && inp.OriginUnitId != inp.AccessUnitId && !Csv(await db.SettingAsync("agenda.centralUnits")).Contains(inp.AccessUnitId))
            blocks.Add("Agendamento permitido somente pela própria unidade de saúde de origem de acesso (parametrização).");
        var limit = await db.SettingNumAsync("agenda.authLimit", 0);
        if (limit > 0 && exam)
        {
            var days = await db.SettingNumAsync("agenda.authLimitDays", 30);
            var since = Format.Now.AddDays(-days);
            var mine = await db.Appointments.Where(x => x.PatientId == inp.PatientId && Active.Contains(x.Status) && x.CreatedAt >= since && x.ProcedureCode != null).Select(x => x.ProcedureCode!).ToListAsync();
            var examCodes = await db.Procedures.Where(p => mine.Contains(p.Code) && (p.Kind == "EXAME" || p.Kind == "PROCEDIMENTO")).Select(p => p.Code).ToListAsync();
            var n = mine.Count(examCodes.Contains);
            if (n >= limit) blocks.Add($"Limite de {limit} autorização(ões) de procedimentos/exames atingido nos últimos {days} dia(s) ({n} no período).");
        }
        var qty = inp.Qty ?? 1;
        if (qty != 1)
        {
            if (qty < 1) blocks.Add("Quantidade inválida.");
            else if (!exam) blocks.Add("A quantidade só pode ser alterada em procedimentos e exames.");
            else if (await db.SettingNumAsync("agenda.allowQty", 0) != 1) blocks.Add("A alteração da quantidade do procedimento/exame não está habilitada (parâmetro).");
            else if (qty > (pr!.QtyMax ?? 99)) blocks.Add($"Quantidade acima do máximo permitido ({pr.QtyMax ?? 99}).");
        }
        var month = a.Date.Month();
        var agreed = await ResolveAgreementAsync(db, inp.ProcedureCode, inp.AgreementId, qty);
        if (agreed.Error is not null) blocks.Add(agreed.Error);
        else
        {
            if (agreed.Agreement is null && exam && await db.SettingNumAsync("agenda.agreementRequired", 0) == 1) blocks.Add("Informe o convênio do procedimento/exame (exigência parametrizada).");
            if (agreed.Agreement is { } ag)
            {
                var q = await db.AgreementQuota.AsNoTracking().FirstOrDefaultAsync(x => x.AgreementId == ag.Id && x.Month == month);
                if (q is not null)
                {
                    if (q.LimitQty > 0 && q.UsedQty + qty > q.LimitQty) blocks.Add($"Cota do convênio {ag.Name} esgotada em quantidade ({q.UsedQty}/{q.LimitQty}).");
                    if (q.LimitValue > 0 && q.UsedValue + agreed.Total > q.LimitValue + 1e-9) blocks.Add($"Cota do convênio {ag.Name} esgotada em valor (limite {Money(q.LimitValue)}).");
                }
            }
            if (!string.IsNullOrEmpty(inp.ProcedureCode))
            {
                var lim = await db.ProcedureLimits.AsNoTracking().FirstOrDefaultAsync(x => x.ProcedureCode == inp.ProcedureCode && x.Month == month);
                var add = agreed.Agreement is not null ? agreed.Total : (pr?.Value ?? 0) * qty;
                if (lim is not null && lim.UsedValue + add > lim.LimitValue + 1e-9) blocks.Add($"Limite mensal em valor do procedimento/exame esgotado (R$ {Money(lim.UsedValue)} de R$ {Money(lim.LimitValue)}).");
            }
        }
        if (!string.IsNullOrEmpty(inp.UserGroupId))
        {
            var g = await db.UserGroups.AsNoTracking().FirstOrDefaultAsync(x => x.Id == inp.UserGroupId);
            var roles = Csv(await db.SettingAsync("agenda.groupRoles"));
            if (g is null || !g.Active) blocks.Add("Grupo de usuários inexistente ou inativo.");
            else
            {
                if (roles.Length > 0 && (inp.Role is null || !roles.Contains(inp.Role))) blocks.Add("Perfil sem permissão para agendar por grupo de usuários.");
                if (!await db.UserGroupMembers.AnyAsync(m => m.GroupId == g.Id && m.PatientId == inp.PatientId)) blocks.Add($"O paciente não integra o grupo {g.Name}.");
                var other = await db.Appointments.AsNoTracking().FirstOrDefaultAsync(x => x.UserGroupId == g.Id && x.SpecialtyId == a.SpecialtyId && Active.Contains(x.Status) && x.Date != a.Date);
                if (other is not null) blocks.Add($"O grupo {g.Name} já está agendado em outra data ({other.Date.Ymd()}): todos os usuários do grupo ficam em uma única data.");
            }
        }
        if (exam && await db.SettingNumAsync("agenda.requesterRequired", 0) == 1) blocks.Add("Informe o profissional requerente do procedimento/exame (exigência parametrizada).");
        return [.. blocks.Distinct()];
    }

    [GeneratedRegex("Cota|Limite semanal|carência", RegexOptions.IgnoreCase)] private static partial Regex Overridable();

    /// <summary>Cria o agendamento (ou encaixe). Cotas só são ultrapassadas com override de perfil autorizado.</summary>
    public static async Task<BookResult> BookAsync(SaudeDb db, BookInput inp)
    {
        var v = await ValidateAsync(db, inp);
        if (v.Data is null) return new(false, v.Blocks, v.Warns);
        var a = v.Data.Agenda;
        var errors = v.Blocks.Where(m => !(inp.Override && Overridable().IsMatch(m))).ToList();
        if (errors.Count > 0) return new(false, errors, v.Warns);
        var needAuth = inp.Encaixe && await db.SettingNumAsync("agenda.encaixeAuthRequired", 1) == 1;
        var count = await db.Appointments.CountAsync();
        var qty = inp.Qty ?? 1;
        var agreed = await ResolveAgreementAsync(db, inp.ProcedureCode, inp.AgreementId, qty);
        var pr = string.IsNullOrEmpty(inp.ProcedureCode) ? null : await db.Procedures.AsNoTracking().FirstOrDefaultAsync(p => p.Code == inp.ProcedureCode);
        var ap = new Appointment
        {
            Id = SaudeDb.NewId(), AgendaId = a.Id, PatientId = inp.PatientId, UnitId = a.UnitId, SpecialtyId = a.SpecialtyId, ProcedureCode = inp.ProcedureCode ?? "0301010072",
            UserGroupId = inp.UserGroupId, AgreementId = agreed.Agreement?.Id, AgreementValue = agreed.Agreement is null ? null : agreed.Total, RiskLevel = inp.RiskLevel, Qty = qty, Auto = false,
            ReasonId = inp.ReasonId, EsusLocal = inp.EsusLocal, ChargeValue = agreed.Agreement is not null ? agreed.Total : (pr?.Value ?? 0) * qty, Kind = IsExam(pr) ? pr!.Kind : "CONSULTA",
            Date = a.Date, Time = inp.Time, Priority = inp.Priority ?? 3, CreatedBy = inp.By, IsEncaixe = inp.Encaixe, EncaixeAuth = inp.Encaixe ? (needAuth ? "PENDENTE" : "AUTORIZADO") : "NAO_EXIGIDA",
            OriginUnitId = inp.OriginUnitId, Span = inp.Span ?? 1, Status = "AGENDADO", CreatedAt = Format.Now, Notes = $"PROTO-{count + 1:000000}",
        };
        db.Add(ap);
        await db.SaveChangesAsync();
        await BumpQuotaAsync(db, a.SpecialtyId, a.ProfessionalId, a.Date.Month(), +1);
        var month = a.Date.Month();
        if (agreed.Agreement is { } ag)
            foreach (var q in await db.AgreementQuota.Where(x => x.AgreementId == ag.Id && x.Month == month).ToListAsync()) { q.UsedQty += qty; q.UsedValue += agreed.Total; }
        if (!string.IsNullOrEmpty(ap.ProcedureCode) && ap.ChargeValue is { } charge && charge != 0)
            foreach (var l in await db.ProcedureLimits.Where(x => x.ProcedureCode == ap.ProcedureCode && x.Month == month).ToListAsync()) l.UsedValue += charge;
        await db.SaveChangesAsync();
        return new(true, [], v.Warns, ap, needAuth);
    }

    private static async Task BumpQuotaAsync(SaudeDb db, string? specialtyId, string? professionalId, string month, int delta)
    {
        if (string.IsNullOrEmpty(specialtyId)) return;
        foreach (var q in await db.Quota.Where(x => x.SpecialtyId == specialtyId && x.Month == month && (x.ProfessionalId == null || x.ProfessionalId == professionalId)).ToListAsync())
            if (delta > 0 || q.UsedQty > 0) q.UsedQty += delta;
        await db.SaveChangesAsync();
    }

    public static async Task EventAsync(SaudeDb db, string appointmentId, string kind, string detail, string? by)
    {
        db.Add(new AppointmentEvent { Id = SaudeDb.NewId(), AppointmentId = appointmentId, Kind = kind, Detail = detail, By = by, At = Format.Now });
        await db.SaveChangesAsync();
    }

    public static async Task<bool> CanPrintVoucherAsync(SaudeDb db, string id)
    {
        var ap = await db.Appointments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        return ap is not null && (!ap.IsEncaixe || ap.EncaixeAuth is "AUTORIZADO" or "NAO_EXIGIDA");
    }

    /// <summary>Cancelamento com motivo, prazo parametrizável, devolução de cotas e retorno à lista de espera.</summary>
    public static async Task<(string? Error, int Returned)> CancelAsync(SaudeDb db, string id, string reason, string? by, bool enforceDeadline = true, bool returnToWaitlist = true)
    {
        var ap = await db.Appointments.FirstOrDefaultAsync(x => x.Id == id);
        if (ap is null) return ("Agendamento inexistente.", 0);
        if (ap.Status == "CANCELADO") return ("Já cancelado.", 0);
        if (string.IsNullOrWhiteSpace(reason)) return ("Informe o motivo do cancelamento.", 0);
        if (enforceDeadline)
        {
            var min = await db.SettingNumAsync("agenda.cancelMinDaysBefore", 0);
            if (min > 0 && (ap.Date - Format.Now).TotalDays < min) return ($"Cancelamento permitido apenas com {min} dia(s) de antecedência.", 0);
        }
        var professionalId = ap.AgendaId is null ? null : await db.Agenda.Where(x => x.Id == ap.AgendaId).Select(x => x.ProfessionalId).FirstOrDefaultAsync();
        ap.Status = "CANCELADO";
        ap.CancelReason = reason;
        ap.CancelledAt = Format.Now;
        var month = ap.Date.Month();
        if (ap.AgreementId is not null && await db.AgreementQuota.FirstOrDefaultAsync(x => x.AgreementId == ap.AgreementId && x.Month == month) is { } aq)
        {
            aq.UsedQty = Math.Max(0, aq.UsedQty - ap.Qty);
            aq.UsedValue = Math.Max(0, Round2(aq.UsedValue - (ap.AgreementValue ?? 0)));
        }
        if (!string.IsNullOrEmpty(ap.ProcedureCode) && ap.ChargeValue is { } charge && charge != 0 && await db.ProcedureLimits.FirstOrDefaultAsync(x => x.ProcedureCode == ap.ProcedureCode && x.Month == month) is { } lim)
            lim.UsedValue = Math.Max(0, Round2(lim.UsedValue - charge));
        await db.SaveChangesAsync();
        await BumpQuotaAsync(db, ap.SpecialtyId, professionalId, month, -1);
        await EventAsync(db, id, "CANCELAMENTO", reason, by);
        var returned = 0;
        if (returnToWaitlist)
        {
            var entries = await db.WaitlistEntries.Where(w => w.AppointmentId == id).ToListAsync();
            foreach (var e in entries)
            {
                var previous = e.PrevStatus ?? "AGUARDANDO";
                e.Status = previous;
                e.Situation = "Retorno à lista";
                e.AppointmentId = null;
                e.UpdatedAt = Format.Now;
                db.Add(new WaitlistStage { Id = SaudeDb.NewId(), EntryId = e.Id, Situation = "Retorno à lista", At = Format.Now, Responsible = by, Priority = e.Priority, Condition = previous, Justification = "Agendamento cancelado: lista restaurada ao estado anterior" });
            }
            await db.SaveChangesAsync();
            returned = entries.Count;
        }
        return (null, returned);
    }

    /// <summary>Horários realmente livres: não ocupados, não reservados, sem bloqueio nem feriado.</summary>
    public static async Task<List<string>> FreeTimesAsync(SaudeDb db, string agendaId)
    {
        var data = await LoadAsync(db, agendaId);
        if (data is null || data.Agenda.Status != "ATIVA") return [];
        var a = data.Agenda;
        if (await db.HolidayForAsync(a.Date, a.UnitId, "AGENDAMENTO", a.IgnoreHoliday) is not null) return [];
        var all = SlotTimes(a.StartTime, a.Slots, a.IntervalMin);
        var covered = Covered(all, data.Appointments.Where(x => x.Status != "CANCELADO" && !x.IsEncaixe));
        var technical = all.Skip(Math.Max(0, all.Count - a.Reserved)).ToHashSet();
        var reserved = data.Reserves.Select(r => r.Time).ToHashSet();
        var free = new List<string>();
        foreach (var t in all)
        {
            if (covered.Contains(t) || technical.Contains(t) || reserved.Contains(t)) continue;
            if (await db.BlockForAsync(a, t) is null) free.Add(t);
        }
        return free;
    }
}
