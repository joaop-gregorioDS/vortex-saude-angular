using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;
using static VortexSaude.Api.Domain.Rules;

namespace VortexSaude.Api.Domain;

public sealed record WaitlistFilter(string? Kind = null, string? Status = null, string? Situation = null, string? SpecialtyId = null, string? ProcedureCode = null, User? Viewer = null);
public sealed record Ranked(WaitlistEntry Entry, int Position);
public sealed record Enrollment(string PatientId, string? Kind, string? SpecialtyId, string? ProcedureCode, int? Priority, string? OriginUnit, string? Cid, string? Justification, bool IsReturn, string? Notes, string Role, string By);

/// <summary>Regulação: inclusão com protocolos de acesso, ordenação da fila, etapas e agendamento a partir da lista.</summary>
public static class Waitlist
{
    private static readonly string[] Regulators = ["ADMIN", "GESTOR", "REGULADOR"];
    public static bool IsRegulator(string? role) => Regulators.Contains(role ?? "");
    public static bool IsOpen(string status) => status is "AGUARDANDO" or "REGULADO";

    private static readonly Dictionary<string, string> SituationStatus = new()
    {
        ["INICIAL"] = "AGUARDANDO", ["MOVIMENTO"] = "AGUARDANDO", ["REGULADA"] = "REGULADO", ["BAIXA"] = "BAIXADO", ["CANCELAMENTO"] = "CANCELADO", ["NEGADA"] = "NEGADO",
    };

    private static readonly (string Name, string Kind, int LimitDays, bool Notify)[] DefaultSituations =
    [
        ("Solicitada", "INICIAL", 0, false), ("Em análise", "MOVIMENTO", 15, true), ("Regulada", "REGULADA", 30, true), ("Agendada", "BAIXA", 0, false),
        ("Negada", "NEGADA", 0, true), ("Cancelada", "CANCELAMENTO", 0, false), ("Transferida", "MOVIMENTO", 15, true), ("Unificada", "CANCELAMENTO", 0, false),
        ("Baixa por agendamento", "BAIXA", 0, false), ("Retorno à lista", "MOVIMENTO", 15, true),
    ];

    public static async Task EnsureSituationsAsync(SaudeDb db)
    {
        var existing = await db.WaitlistSituations.Select(s => s.Name).ToListAsync();
        foreach (var s in DefaultSituations.Where(s => !existing.Contains(s.Name)))
            db.Add(new WaitlistSituation { Id = SaudeDb.NewId(), Name = s.Name, Kind = s.Kind, LimitDays = s.LimitDays, Notify = s.Notify, Active = true });
        await db.SaveChangesAsync();
    }

    private static async Task<bool> FlagAsync(SaudeDb db, string key, int def) => await db.SettingNumAsync(key, def) == 1;

    /// <summary>Fila ordenada por prioridade, posição no protocolo e data do pedido, com a posição de cada solicitação em aberto.</summary>
    public static async Task<List<Ranked>> ListAsync(SaudeDb db, WaitlistFilter f)
    {
        var query = db.WaitlistEntries.AsNoTracking().AsQueryable();
        if (f.Kind is not null) query = query.Where(e => e.Kind == f.Kind);
        if (f.Situation is not null) query = query.Where(e => e.Situation == f.Situation);
        if (f.Status is not null) query = query.Where(e => e.Status == f.Status);
        if (f.SpecialtyId is not null) query = query.Where(e => e.SpecialtyId == f.SpecialtyId);
        if (f.ProcedureCode is not null) query = query.Where(e => e.ProcedureCode == f.ProcedureCode);
        var viewer = f.Viewer;
        if (viewer is not null && await FlagAsync(db, "waitlist.restrictByOrigin", 0) && !IsRegulator(viewer.Role)
            && !(viewer.UnitId is not null && Csv(await db.SettingAsync("waitlist.centralUnits")).Contains(viewer.UnitId)))
        {
            var unit = viewer.UnitId ?? "__nenhuma__";
            query = query.Where(e => e.OriginUnit == unit);
        }
        var rows = await query.ToListAsync();
        if (viewer is not null && !IsRegulator(viewer.Role))
        {
            var specialties = Csv(viewer.WaitlistSpecialtyIds);
            var procedures = Csv(viewer.WaitlistProcedureCodes);
            if (specialties.Length > 0 || procedures.Length > 0)
                rows = [.. rows.Where(r => r.Kind == "CONSULTA"
                    ? specialties.Length == 0 || (r.SpecialtyId is not null && specialties.Contains(r.SpecialtyId))
                    : procedures.Length == 0 || (r.ProcedureCode is not null && procedures.Contains(r.ProcedureCode)))];
        }
        var order = new Dictionary<string, int>();
        foreach (var p in await db.ProtocolPositions.AsNoTracking().ToListAsync()) order[$"{p.ProtocolId}|{p.Name}"] = p.Order;
        var sorted = rows.OrderBy(e => e.Priority).ThenBy(e => order.GetValueOrDefault($"{e.ProtocolId}|{e.PositionName}", 99)).ThenBy(e => e.RequestedAt);
        var counter = new Dictionary<string, int>();
        return [.. sorted.Select(e =>
        {
            if (!IsOpen(e.Status)) return new Ranked(e, 0);
            var key = e.SpecialtyId ?? e.ProcedureCode ?? "-";
            counter[key] = counter.GetValueOrDefault(key) + 1;
            return new Ranked(e, counter[key]);
        })];
    }

    public static double[] StageDurations(IReadOnlyList<WaitlistStage> stages)
    {
        var now = Format.Now;
        return [.. stages.Select((s, i) => JsRound(((i + 1 < stages.Count ? stages[i + 1].At : now) - s.At).TotalDays * 10) / 10)];
    }

    private static bool ValidAnswer(string type, string value, string? options)
    {
        var v = value.Trim();
        return type switch
        {
            "NUMERICA" => Regex.IsMatch(v, @"^-?\d+$"),
            "DECIMAL" => Regex.IsMatch(v, @"^-?\d+([.,]\d+)?$"),
            "DATA" => DateTime.TryParse(v, CultureInfo.InvariantCulture, DateTimeStyles.None, out _),
            "CAIXA" => new[] { "sim", "nao", "não", "true", "false" }.Contains(v.ToLowerInvariant()),
            "LISTA" => Csv(options).Contains(v),
            _ => v.Length > 0,
        };
    }

    public static async Task<(List<string> Errors, WaitlistEntry? Entry, bool Locked)> EnrollAsync(SaudeDb db, Enrollment i)
    {
        var errors = new List<string>();
        var kind = i.Kind ?? (string.IsNullOrEmpty(i.SpecialtyId) ? "EXAME" : "CONSULTA");
        var regulator = IsRegulator(i.Role);
        if (!await db.Patients.AnyAsync(p => p.Id == i.PatientId)) return (["Paciente não encontrado."], null, false);
        var specialtyId = Format.Blank(i.SpecialtyId);
        var code = Format.Blank(i.ProcedureCode);
        if (specialtyId is null && code is null) errors.Add("Informe a especialidade ou o procedimento/exame.");
        var cbo = specialtyId is null ? null : await db.Specialties.Where(s => s.Id == specialtyId).Select(s => s.Cbo).FirstOrDefaultAsync();
        var missing = await Booking.MissingDocsAsync(db, i.PatientId, cbo, code);
        if (missing.Count > 0) errors.Add($"Anexo(s) obrigatório(s) ausente(s) para o usuário: {string.Join(", ", missing)}.");
        var duplicate = db.WaitlistEntries.Where(w => w.PatientId == i.PatientId && (w.Status == "AGUARDANDO" || w.Status == "REGULADO"));
        if (specialtyId is not null) duplicate = duplicate.Where(w => w.SpecialtyId == specialtyId);
        if (code is not null) duplicate = duplicate.Where(w => w.ProcedureCode == code);
        if (await duplicate.AnyAsync()) errors.Add("Já existe lista de espera em aberto deste paciente para o mesmo destino (duplicidade).");
        if (i.IsReturn)
        {
            errors.Add("Profissional solicitante obrigatório em consultas de retorno.");
            if (await FlagAsync(db, "waitlist.returnNeedsExpected", 0)) errors.Add("Informe a data de previsão do atendimento (retorno).");
        }
        // protocolo de acesso: pelo destino ou pelos termos-chave da justificativa
        var protocols = await db.AccessProtocols.AsNoTracking().Where(p => p.Active).ToListAsync();
        var text = (i.Justification ?? "").ToLowerInvariant();
        var protocol = protocols.FirstOrDefault(p => (specialtyId is not null && Csv(p.SpecialtyIds).Contains(specialtyId)) || (code is not null && Csv(p.ProcedureCodes).Contains(code)))
            ?? protocols.FirstOrDefault(p => Csv(p.Keywords).Any(k => text.Contains(k.ToLowerInvariant())));
        var priority = i.Priority ?? 3;
        string? positionName = null;
        if (!regulator && await FlagAsync(db, "waitlist.blockPriorityRequester", 0)) priority = 3;
        if (protocol is not null)
        {
            if (!string.IsNullOrEmpty(protocol.RequesterSpecialtyIds)) errors.Add("Informe o profissional solicitante (o protocolo restringe as especialidades aptas).");
            var questions = await db.ProtocolQuestions.AsNoTracking().Where(q => q.ProtocolId == protocol.Id).OrderBy(q => q.Order).ToListAsync();
            foreach (var q in questions) if (q.Required) errors.Add($"Resposta obrigatória do protocolo: \"{q.Text}\".");
            if (protocol.CidRequired && string.IsNullOrEmpty(i.Cid)) errors.Add("CID obrigatório para este protocolo.");
            var level = priority;
            positionName = await db.ProtocolPositions.Where(p => p.ProtocolId == protocol.Id && p.Priority == level).OrderBy(p => p.Order).Select(p => p.Name).FirstOrDefaultAsync();
        }
        if (await FlagAsync(db, "waitlist.cidRequired", 0) && string.IsNullOrEmpty(i.Cid)) errors.Add("CID obrigatório (parâmetro do município).");
        if (errors.Count > 0) return (errors, null, false);
        var now = Format.Now;
        var entry = new WaitlistEntry
        {
            Id = SaudeDb.NewId(), PatientId = i.PatientId, Kind = kind, SpecialtyId = specialtyId, ProcedureCode = code, ProtocolId = protocol?.Id, Priority = priority, PriorityLocked = false,
            PositionName = positionName, OriginUnit = i.OriginUnit, Cid = i.Cid, IsReturn = i.IsReturn, AccessVia = regulator ? "REGULACAO" : "SOLICITANTE", LaudoType = "NENHUM",
            Justification = i.Justification, Notes = i.Notes, Sessions = 1, Situation = "Solicitada", Status = "AGUARDANDO", RequestedAt = now,
        };
        db.Add(entry);
        db.Add(new WaitlistStage { Id = SaudeDb.NewId(), EntryId = entry.Id, Situation = "Solicitada", At = now, Responsible = i.By, Priority = priority, PriorityLevel = positionName ?? $"Nível {priority}", Condition = "ABERTA", Justification = i.Justification });
        await db.SaveChangesAsync();
        return ([], entry, false);
    }

    public static async Task<string?> MoveStageAsync(SaudeDb db, string entryId, string situation, string role, string by, string? justification, string? observation, int? newPriority)
    {
        var e = await db.WaitlistEntries.FirstOrDefaultAsync(x => x.Id == entryId);
        if (e is null) return "Lista de espera inexistente.";
        var sit = await db.WaitlistSituations.AsNoTracking().FirstOrDefaultAsync(s => s.Name == situation);
        if (sit is null || !sit.Active) return $"Situação \"{situation}\" inexistente ou inativa.";
        if (!string.IsNullOrEmpty(sit.Roles) && !Csv(sit.Roles).Contains(role)) return $"O perfil {role} não pode usar a situação \"{sit.Name}\".";
        var regulator = IsRegulator(role);
        if (e.Status == "NEGADO" && !regulator && sit.Kind != "NEGADA") return "Solicitação negada pela regulação não pode ser reaberta pelo solicitante.";
        if (sit.Kind == "CANCELAMENTO" && (string.IsNullOrWhiteSpace(justification) || string.IsNullOrWhiteSpace(observation))) return "Informe o motivo e a observação do cancelamento.";
        var priority = e.Priority;
        if (newPriority is { } p && p != e.Priority)
        {
            if (!regulator && await FlagAsync(db, "waitlist.blockPriorityRequester", 0)) return "Somente a regulação pode alterar a prioridade das etapas.";
            if (e.PriorityLocked && !regulator) return "Prioridade definida automaticamente pelo protocolo: não pode ser modificada pelo solicitante.";
            priority = p;
        }
        var status = SituationStatus.GetValueOrDefault(sit.Kind, "AGUARDANDO");
        var now = Format.Now;
        var stage = new WaitlistStage { Id = SaudeDb.NewId(), EntryId = entryId, Situation = sit.Name, At = now, Responsible = by, Priority = priority, PriorityLevel = $"Nível {priority}", Condition = status, Justification = justification, Observation = observation };
        db.Add(stage);
        e.Situation = sit.Name;
        e.Status = status;
        e.Priority = priority;
        e.UpdatedAt = now;
        if (status == "REGULADO") { e.RegulatedBy = by; e.RegulatedAt = now; }
        if (sit.Notify) db.Add(new WaitlistNotice { Id = SaudeDb.NewId(), EntryId = entryId, StageId = stage.Id, Kind = "MOVIMENTO", CreatedAt = now });
        await db.SaveChangesAsync();
        return null;
    }

    /// <summary>Listas em aberto do mesmo paciente e do mesmo grupo SIGTAP.</summary>
    private static async Task<List<WaitlistEntry>> PendingSameGroupAsync(SaudeDb db, WaitlistEntry e)
    {
        if (string.IsNullOrEmpty(e.ProcedureCode)) return [];
        var code = e.ProcedureCode;
        var group = await db.ProcedureGroups.AsNoTracking().FirstOrDefaultAsync(g => g.Codes!.Contains(code));
        var prefix = group?.Prefix ?? code[..Math.Min(4, code.Length)];
        return await db.WaitlistEntries.Where(w => w.PatientId == e.PatientId && (w.Status == "AGUARDANDO" || w.Status == "REGULADO") && w.Id != e.Id && w.ProcedureCode!.StartsWith(prefix)).ToListAsync();
    }

    public static async Task<(List<string> Errors, string? AppointmentId, int Linked)> ScheduleAsync(SaudeDb db, string entryId, string agendaId, string time, string by, string role)
    {
        var e = await db.WaitlistEntries.FirstOrDefaultAsync(x => x.Id == entryId);
        if (e is null || !IsOpen(e.Status)) return (["Lista inexistente ou já encerrada."], null, 0);
        if (e.Kind != "CONSULTA" && string.IsNullOrEmpty(e.ProcedureCode)) return (["Lista sem procedimento definido."], null, 0);
        var agenda = await db.Agenda.AsNoTracking().FirstOrDefaultAsync(x => x.Id == agendaId);
        if (agenda is null) return (["Agenda inexistente."], null, 0);
        if (!string.IsNullOrEmpty(e.SpecialtyId) && agenda.SpecialtyId != e.SpecialtyId) return (["A agenda é de outra especialidade."], null, 0);
        if (!string.IsNullOrEmpty(e.DestUnit) && agenda.UnitId != e.DestUnit) return (["A lista está direcionada a outra unidade de atendimento."], null, 0);
        var r = await Booking.BookAsync(db, new BookInput(agendaId, time, e.PatientId) { Role = role, By = by, Priority = e.Priority, ProcedureCode = e.ProcedureCode, OriginUnitId = e.OriginUnit });
        if (!r.Ok) return (r.Errors, null, 0);
        var ap = r.Appointment!;
        var now = Format.Now;
        e.PrevStatus = e.Status;
        e.Status = "AGENDADO";
        e.Situation = "Agendada";
        e.AppointmentId = ap.Id;
        e.UpdatedAt = now;
        db.Add(new WaitlistStage
        {
            Id = SaudeDb.NewId(), EntryId = entryId, Situation = "Agendada", At = now, Responsible = by, Priority = e.Priority, Condition = "AGENDADO",
            Observation = JsonSerializer.Serialize(new { agendaId, data = agenda.Date.Ymd(), hora = time, protocolo = ap.Notes, unidade = agenda.UnitId }, new JsonSerializerOptions { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping }),
        });
        var linked = await PendingSameGroupAsync(db, e);
        foreach (var o in linked)
        {
            o.PrevStatus = o.Status;
            o.Status = "BAIXADO";
            o.Situation = "Baixa por agendamento";
            o.AppointmentId = ap.Id;
            db.Add(new WaitlistStage { Id = SaudeDb.NewId(), EntryId = o.Id, Situation = "Baixa por agendamento", At = now, Responsible = by, Priority = o.Priority, Condition = "BAIXADO", Justification = $"Baixa por agendamento da lista {entryId} (mesmo grupo SIGTAP)" });
        }
        await db.SaveChangesAsync();
        return ([], ap.Id, linked.Count);
    }

    // ---- funções do regulador, critérios e ordem manual ----
    private static readonly string[] CriteriaDefault = ["IDOSO", "GESTANTE", "PCD", "CRIANCA", "LACTANTE", "DOENTE_CRONICO"];

    public static async Task<string[]> CriteriaAsync(SaudeDb db)
    {
        var configured = Csv(await db.SettingAsync("reg.criteria"));
        return configured.Length > 0 ? configured : CriteriaDefault;
    }

    public static async Task<object?> PendingForRegulatorAsync(SaudeDb db, AuthUser user)
    {
        var configured = await db.SettingAsync($"reg.role.{user.Id}");
        var regulator = configured.Length > 0 ? configured != "-" && Csv(configured).Contains("REGULADOR") : IsRegulator(user.Role);
        if (!regulator) return null;
        var query = db.WaitlistEntries.Where(w => w.Status == "AGUARDANDO" && w.RegulatedAt == null);
        var count = await query.CountAsync();
        if (count == 0) return null;
        return new { count, oldest = await query.OrderBy(w => w.RequestedAt).Select(w => (DateTime?)w.RequestedAt).FirstOrDefaultAsync() };
    }
}
