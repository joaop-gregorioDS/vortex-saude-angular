using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Features;
using static VortexSaude.Api.Domain.Rules;

namespace VortexSaude.Api.Domain;

public sealed record Measure(string Name, string Fn, string? F, string? Flag, string? Base);
public sealed record Spec(string Id, string Dash, string Title, string Source, string[] GroupBy, Measure[] Measures, string Kind, string? RowFilter, bool NoPeriod, int? Top, string? Unit, string? Note);
public sealed record DashGroup(string Id, string Title, string Menu);
public sealed record Catalog(DashGroup[] Groups, Dictionary<string, string[]> Access, Spec[] Specs);

public sealed record Series(string Name, double[] Values);
public sealed record ChartMeta(string Source, string Type, string Method, [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Note);
public sealed record ChartData(string Id, string Title, string Kind, string[] GroupBy, List<string> Labels, List<Series> Series, double Total,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Unit, bool Truncated, ChartMeta Meta, string Summary);
public sealed record ChartFilter(DateTime From, DateTime To, string? UnitId, string? SpecialtyId);

public sealed class Row(DateTime date, Dictionary<string, string> dims, string? unit = null, string? specialty = null)
{
    public DateTime Date => date;
    public string? Unit => unit;
    public string? Specialty => specialty;
    public Dictionary<string, string> Dims => dims;
    public Dictionary<string, double> Num { get; } = new() { ["one"] = 1 };
    public HashSet<string> Flags { get; } = [];
    public string Person { get; init; } = "";
    public Row With(string flag, bool on) { if (on) Flags.Add(flag); return this; }
    public Row Set(string field, double value) { Num[field] = value; return this; }
    public string Dim(string name) => dims.GetValueOrDefault(name) ?? "—";
}

/// <summary>Motor de indicadores: fontes de dados, agrupamento por dimensões, medidas e resumo. O catálogo vem de chart-catalog.json.</summary>
public static class Charts
{
    public static readonly Catalog Catalog = Load();
    private static Catalog Load()
    {
        using var stream = typeof(Charts).Assembly.GetManifestResourceStream("chart-catalog.json")!;
        return JsonSerializer.Deserialize<Catalog>(stream, JsonSerializerOptions.Web)!;
    }

    // ---- acesso por perfil ----
    private static async Task<Dictionary<string, string[]>> ReadJsonAsync(SaudeDb db, string key)
    {
        try { return JsonSerializer.Deserialize<Dictionary<string, string[]>>(await db.SettingAsync(key, "{}")) ?? []; }
        catch (JsonException) { return []; }
    }

    public static async Task<List<string>> DashesForAsync(SaudeDb db, AuthUser user)
    {
        var access = new Dictionary<string, string[]>(Catalog.Access);
        foreach (var (k, v) in await ReadJsonAsync(db, "dash.access")) access[k] = v;
        var overrides = (await ReadJsonAsync(db, "dash.operator")).GetValueOrDefault(user.Id);
        var byRole = Catalog.Groups.Where(d => user.Role == "ADMIN" || (access.GetValueOrDefault(d.Id)?.Contains(user.Role) ?? false)).Select(d => d.Id).ToList();
        return overrides is null ? byRole : [.. Catalog.Groups.Select(d => d.Id).Where(id => overrides.Contains(id) || (byRole.Contains(id) && !overrides.Contains($"-{id}")))];
    }

    public static async Task<List<Spec>> ChartsForAsync(SaudeDb db, AuthUser user, string dash)
    {
        var hidden = await ReadJsonAsync(db, "dash.chartHidden");
        return [.. Catalog.Specs.Where(s => s.Dash == dash && (user.Role == "ADMIN" || !(hidden.GetValueOrDefault(s.Id)?.Contains(user.Role) ?? false)))];
    }

    // ---- rótulos ----
    private static readonly string[] Weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    private static readonly string[] Priorities = ["", "1 · Urgência", "2 · Prioritário", "3 · Rotina", "4 · Eletivo"];
    private static string Priority(int p) => p >= 0 && p < Priorities.Length ? Priorities[p] : p.ToString();
    private static string Sex(string? s) => s == "F" ? "Feminino" : s == "M" ? "Masculino" : "Não informado";
    private static string Year(DateTime d) => d.Year.ToString(CultureInfo.InvariantCulture);
    private static int Age(DateTime birth, DateTime at) => (int)Math.Floor((at - birth).TotalDays / 365.25);
    private static string Band(int a) => a < 5 ? "00-04" : a < 10 ? "05-09" : a < 20 ? "10-19" : a < 30 ? "20-29" : a < 40 ? "30-39" : a < 50 ? "40-49" : a < 60 ? "50-59" : a < 70 ? "60-69" : "70+";

    private static readonly Dictionary<string, string> DimNames = new()
    {
        ["ym"] = "Ano e mês", ["year"] = "Ano", ["weekday"] = "Dia da semana", ["unit"] = "Unidade de saúde", ["origin"] = "Unidade de origem", ["specialty"] = "Especialidade",
        ["professional"] = "Profissional", ["sex"] = "Sexo", ["status"] = "Situação", ["priority"] = "Prioridade", ["kind"] = "Tipo", ["procGroup"] = "Grupo de procedimento",
        ["unitType"] = "Tipo de unidade", ["procedure"] = "Procedimento/exame", ["situation"] = "Situação", ["operator"] = "Operador", ["risk"] = "Classificação de risco",
        ["type"] = "Tipo de atendimento", ["cid"] = "CID-10", ["cbo"] = "CBO", ["shift"] = "Turno", ["prazo"] = "Prazo da classificação", ["ageSex"] = "Faixa etária e sexo",
        ["ageBand"] = "Faixa etária", ["item"] = "Insumo", ["group"] = "Grupo", ["reason"] = "Tipo de operação", ["vaccine"] = "Vacina", ["hour"] = "Hora", ["result"] = "Resultado",
        ["role"] = "Perfil", ["district"] = "Bairro", ["program"] = "Programa / linha de cuidado", ["team"] = "Equipe", ["area"] = "Área", ["microarea"] = "Microárea",
        ["covenant"] = "Convênio", ["fund"] = "Fonte de recurso", ["provider"] = "Prestador", ["competence"] = "Competência",
    };
    private static string DimName(string d) => DimNames.GetValueOrDefault(d, d);

    private static readonly Dictionary<string, string> SourceNames = new()
    {
        ["agend"] = "Agendamentos", ["fila"] = "Listas de espera", ["mov"] = "Movimentações das listas", ["atend"] = "Atendimentos finalizados", ["entrada"] = "Entradas de insumos",
        ["saida"] = "Saídas/dispensações de insumos", ["lotes"] = "Estoque por lote", ["vac"] = "Aplicações de vacinas", ["acessos"] = "Acessos ao sistema", ["operadores"] = "Operadores",
        ["pacientes"] = "Cadastro de pacientes", ["exames"] = "Exames solicitados e com resultado", ["programas"] = "Inscrições em programas e linhas de cuidado",
        ["familias"] = "Famílias cadastradas por equipe", ["faturas"] = "Faturas de prestadores", ["odonto"] = "Odontograma (índice CPOD por paciente)",
    };

    // ---- carregadores ----
    private static async Task<List<Row>> LoadAsync(SaudeDb db, string source, ChartFilter f, bool noPeriod)
    {
        var units = await db.Units.AsNoTracking().ToDictionaryAsync(u => u.Id);
        var specialties = await db.SpecialtyNamesAsync();
        var professionals = await db.Professionals.AsNoTracking().ToDictionaryAsync(p => p.Id);
        var procedures = await db.Procedures.AsNoTracking().ToDictionaryAsync(p => p.Code);
        var (from, to) = noPeriod ? (DateTime.MinValue, DateTime.MaxValue) : (f.From, f.To);

        string UnitName(string? id, string fallback = "Não informada") => id is not null && units.TryGetValue(id, out var u) ? u.Name : fallback;
        string ProcName(string? code, string fallback = "—") => code is not null && procedures.TryGetValue(code, out var p) ? p.Name : code ?? fallback;

        switch (source)
        {
            case "agend":
            {
                var list = await db.Appointments.AsNoTracking().Include(a => a.Patient).Include(a => a.Agenda).Where(a => a.Date >= from && a.Date <= to).ToListAsync();
                return [.. list.Select(a =>
                {
                    var p = a.ProcedureCode is not null ? procedures.GetValueOrDefault(a.ProcedureCode) : null;
                    var prof = a.Agenda is not null ? professionals.GetValueOrDefault(a.Agenda.ProfessionalId) : null;
                    return new Row(a.Date, new()
                    {
                        ["ym"] = a.Date.Month(), ["year"] = Year(a.Date), ["weekday"] = Weekdays[(int)a.Date.DayOfWeek], ["unit"] = UnitName(a.UnitId), ["origin"] = UnitName(a.OriginUnitId),
                        ["specialty"] = specialties.Name(a.SpecialtyId), ["professional"] = prof?.Name ?? "—", ["sex"] = Sex(a.Patient.Sex), ["status"] = a.Status, ["priority"] = Priority(a.Priority),
                        ["kind"] = p?.Kind ?? a.Kind, ["procGroup"] = (a.ProcedureCode ?? "—") is var c && c.Length > 4 ? c[..4] : a.ProcedureCode ?? "—",
                        ["unitType"] = a.UnitId is not null && units.TryGetValue(a.UnitId, out var u) ? u.Type : "—", ["procedure"] = p?.Name ?? a.ProcedureCode ?? "—",
                    }, a.UnitId, a.SpecialtyId) { Person = a.PatientId }
                        .Set("value", p?.Value ?? 0).With("absent", a.Status == "FALTOU").With("base", a.Status is "FALTOU" or "ATENDIDO").With("valid", a.Status != "CANCELADO");
                })];
            }
            case "fila":
            {
                var list = await db.WaitlistEntries.AsNoTracking().Include(e => e.Patient).Where(e => e.RequestedAt >= from && e.RequestedAt <= to).ToListAsync();
                var now = Format.Now;
                return [.. list.Select(e =>
                {
                    var open = Waitlist.IsOpen(e.Status);
                    var days = ((open ? now : e.UpdatedAt) - e.RequestedAt).TotalDays;
                    return new Row(e.RequestedAt, new()
                    {
                        ["ym"] = e.RequestedAt.Month(), ["year"] = Year(e.RequestedAt), ["specialty"] = specialties.Name(e.SpecialtyId), ["procedure"] = ProcName(e.ProcedureCode),
                        ["priority"] = Priority(e.Priority), ["situation"] = e.Situation, ["sex"] = Sex(e.Patient.Sex), ["origin"] = UnitName(e.OriginUnit, e.OriginUnit ?? "Não informada"),
                        ["kind"] = e.Kind, ["status"] = e.Status,
                    }, null, e.SpecialtyId) { Person = e.PatientId }.Set("days", Math.Max(0, days)).With("open", open);
                })];
            }
            case "mov":
            {
                var list = await db.WaitlistStages.AsNoTracking().Include(s => s.Entry).Where(s => s.At >= from && s.At <= to).ToListAsync();
                return [.. list.Select(s => new Row(s.At, new()
                {
                    ["ym"] = s.At.Month(), ["weekday"] = Weekdays[(int)s.At.DayOfWeek], ["operator"] = s.Responsible ?? "Não informado", ["specialty"] = specialties.Name(s.Entry.SpecialtyId),
                    ["procedure"] = ProcName(s.Entry.ProcedureCode), ["origin"] = UnitName(s.Entry.OriginUnit, s.Entry.OriginUnit ?? "Não informada"), ["situation"] = s.Situation, ["kind"] = s.Entry.Kind,
                }, null, s.Entry.SpecialtyId) { Person = s.Entry.PatientId })];
            }
            case "atend":
            {
                var list = await db.Encounters.AsNoTracking().Include(e => e.Patient).Where(e => e.Status == "FINALIZADO" && e.EndedAt >= from && e.EndedAt <= to).ToListAsync();
                return [.. list.Select(e =>
                {
                    var d = e.EndedAt!.Value;
                    var prof = e.ProfessionalId is not null ? professionals.GetValueOrDefault(e.ProfessionalId) : null;
                    var wait = e.StartedAt is { } s ? (s - e.ArrivedAt).TotalMinutes : 0;
                    var risk = e.RiskLevel is { } level ? ProntoEndpoints.Risks.GetValueOrDefault(level) : null;
                    var age = Age(e.Patient.BirthDate, d);
                    var deadline = risk is null || e.StartedAt is null ? "Sem classificação" : wait <= risk.MaxWait ? "No prazo" : "Fora do prazo";
                    return new Row(d, new()
                    {
                        ["ym"] = d.Month(), ["year"] = Year(d), ["unit"] = UnitName(e.UnitId), ["professional"] = e.ProfessionalName ?? prof?.Name ?? "—",
                        ["risk"] = risk?.Name.Split(" ·")[0] ?? "Sem classificação", ["type"] = e.Type, ["cid"] = e.Cid ?? "Sem CID", ["specialty"] = specialties.Name(prof?.SpecialtyId),
                        ["cbo"] = prof?.Cbo ?? "Não informado", ["procedure"] = ProcName(e.ProcedureCode, "Sem procedimento"),
                        ["shift"] = d.Hour < 12 ? "Manhã" : d.Hour < 18 ? "Tarde" : "Noite", ["prazo"] = deadline, ["ageSex"] = $"{Band(age)} · {Sex(e.Patient.Sex)}", ["ageBand"] = Band(age), ["sex"] = Sex(e.Patient.Sex),
                    }, e.UnitId, prof?.SpecialtyId) { Person = e.PatientId }.Set("waitMin", Math.Max(0, wait)).With("odonto", e.Type == "ODONTO");
                })];
            }
            case "entrada" or "saida":
            {
                var type = source == "entrada" ? "ENTRADA" : "SAIDA";
                var list = await db.StockMovements.AsNoTracking().Include(m => m.Item).Include(m => m.Lot).Where(m => m.Type == type && m.At >= from && m.At <= to).ToListAsync();
                return [.. list.Select(m => new Row(m.At, new()
                {
                    ["ym"] = m.At.Month(), ["unit"] = UnitName(m.UnitId, "—"), ["item"] = m.Item.Name, ["group"] = m.Item.GroupName ?? "Sem grupo", ["reason"] = m.Reason ?? "Não informado",
                }, m.UnitId) { Person = m.PatientId ?? m.Item.Name.ToLowerInvariant() }.Set("qty", m.Qty).Set("value", m.Qty * (m.Lot?.Cost ?? 0)))];
            }
            case "lotes":
            {
                var list = await db.StockLots.AsNoTracking().Include(l => l.Item).ToListAsync();
                var now = Format.Now;
                return [.. list.Select(l => new Row(l.Expiry, new() { ["unit"] = UnitName(l.UnitId, "—"), ["item"] = l.Item.Name, ["group"] = l.Item.GroupName ?? "Sem grupo" }, l.UnitId) { Person = l.Item.Name.ToLowerInvariant() }
                    .Set("qty", l.Qty).Set("value", l.Qty * l.Cost).With("expired", l.Expiry < now && l.Qty > 0).With("expiring90", l.Expiry >= now && l.Expiry < now.AddDays(90) && l.Qty > 0).With("inStock", l.Qty > 0))];
            }
            case "vac":
            {
                var list = await db.VaccineApplications.AsNoTracking().Include(v => v.Vaccine).Include(v => v.Patient).Where(v => v.Date >= from && v.Date <= to).ToListAsync();
                return [.. list.Select(v =>
                {
                    var g = (v.GroupName ?? "").ToLowerInvariant();
                    return new Row(v.Date, new() { ["ym"] = v.Date.Month(), ["unit"] = UnitName(v.UnitId), ["vaccine"] = v.Vaccine.Name, ["sex"] = Sex(v.Patient.Sex), ["group"] = v.GroupName ?? "Rotina" }, v.UnitId) { Person = v.PatientId }
                        .With("gestante", g.Contains("gestante")).With("puerpera", g.Contains("puérpera") || g.Contains("puerpera")).With("viajante", g.Contains("viajante"));
                })];
            }
            case "acessos":
            {
                var list = await db.LoginLogs.AsNoTracking().Where(l => l.At >= from && l.At <= to).ToListAsync();
                return [.. list.Select(l => new Row(l.At, new() { ["ym"] = l.At.Month(), ["hour"] = $"{l.At.Hour:00}h", ["operator"] = l.Identifier, ["result"] = l.Success ? "Sucesso" : "Falha" }) { Person = l.Identifier }.With("success", l.Success))];
            }
            case "operadores":
            {
                var list = await db.Users.AsNoTracking().ToListAsync();
                return [.. list.Select(u => new Row(u.CreatedAt, new() { ["role"] = u.Role, ["situation"] = u.Active ? "Ativo" : "Inativo" }, u.UnitId) { Person = u.Id })];
            }
            case "exames":
            {
                var list = await db.ExamRequests.AsNoTracking().Include(x => x.Encounter).ThenInclude(e => e.Patient).Where(x => x.CreatedAt >= from && x.CreatedAt <= to).ToListAsync();
                return [.. list.Select(x => new Row(x.CreatedAt, new()
                {
                    ["ym"] = x.CreatedAt.Month(), ["year"] = Year(x.CreatedAt), ["unit"] = UnitName(x.Encounter.UnitId), ["procedure"] = ProcName(x.ProcedureCode),
                    ["situation"] = x.Status == "RESULTADO" ? "Resultado lançado" : "Solicitado", ["sex"] = Sex(x.Encounter.Patient.Sex),
                }, x.Encounter.UnitId) { Person = x.Encounter.PatientId }.With("done", x.Status == "RESULTADO"))];
            }
            case "programas":
            {
                var list = await db.ProgramEnrollments.AsNoTracking().Where(e => e.EnrolledAt >= from && e.EnrolledAt <= to).ToListAsync();
                var programs = await db.Programs.AsNoTracking().ToDictionaryAsync(p => p.Id);
                var ids = list.Select(e => e.PatientId).Distinct().ToList();
                var patients = await db.Patients.AsNoTracking().Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id);
                return [.. list.Select(e =>
                {
                    var program = programs.GetValueOrDefault(e.ProgramId);
                    var p = patients.GetValueOrDefault(e.PatientId);
                    var age = p is null ? 0 : Age(p.BirthDate, e.EnrolledAt);
                    return new Row(e.EnrolledAt, new()
                    {
                        ["ym"] = e.EnrolledAt.Month(), ["year"] = Year(e.EnrolledAt), ["program"] = program?.Name ?? "—", ["template"] = program?.Template ?? "",
                        ["situation"] = e.ExitedAt is null ? "Ativa" : "Encerrada", ["sex"] = Sex(p?.Sex), ["ageBand"] = Band(age),
                    }) { Person = e.PatientId };
                })];
            }
            case "familias":
            {
                var families = await db.Families.AsNoTracking().Where(x => x.Active).ToListAsync();
                var dwellings = await db.Dwellings.AsNoTracking().ToDictionaryAsync(d => d.Id);
                var microareas = await db.Microareas.AsNoTracking().ToDictionaryAsync(m => m.Id);
                var areas = await db.Areas.AsNoTracking().ToDictionaryAsync(a => a.Id);
                var teams = await db.Teams.AsNoTracking().Where(t => t.Active).OrderBy(t => t.Ine).ToListAsync();
                return [.. families.Select(fm =>
                {
                    var d = fm.DwellingId is null ? null : dwellings.GetValueOrDefault(fm.DwellingId);
                    var m = d?.MicroareaId is null ? null : microareas.GetValueOrDefault(d.MicroareaId);
                    var a = m is null ? null : areas.GetValueOrDefault(m.AreaId);
                    var t = a is null ? null : teams.FirstOrDefault(x => x.AreaId == a.Id);
                    return new Row(fm.CreatedAt, new()
                    {
                        ["team"] = t is null ? "Sem equipe vinculada" : $"{t.Name} ({t.Ine})", ["area"] = a?.Name ?? "Sem área",
                        ["microarea"] = m is null ? "Sem microárea" : $"{m.Code} · {m.Name}", ["district"] = d?.District ?? "Não informado",
                    }, t?.UnitId) { Person = fm.ResponsibleId ?? fm.Id };
                })];
            }
            case "faturas":
            {
                var list = await db.BillingInvoices.AsNoTracking().Where(i => i.At >= from && i.At <= to).ToListAsync();
                var contracts = await db.Contracts.AsNoTracking().ToDictionaryAsync(c => c.Id);
                return [.. list.Select(i =>
                {
                    var c = i.ContractId is null ? null : contracts.GetValueOrDefault(i.ContractId);
                    return new Row(i.At, new()
                    {
                        ["covenant"] = c?.Covenant ?? "Sem convênio", ["fund"] = c?.FundSource ?? "Sem fonte de recurso", ["provider"] = c?.Provider ?? "Sem prestador", ["competence"] = i.Competence, ["status"] = i.Status,
                    }, i.UnitId) { Person = (c?.Provider ?? i.Number).ToLowerInvariant() }.Set("gross", i.Gross).Set("taxes", i.Taxes).Set("total", i.Total).With("prestador", i.Kind == "PRESTADOR");
                })];
            }
            case "odonto":
            {
                var entries = await db.DentalEntries.AsNoTracking().Where(d => d.Kind == "DIAGNOSTICO" && d.Status != "CANCELADO").OrderBy(d => d.CreatedAt).ToListAsync();
                var last = new Dictionary<(string Patient, string Tooth), string>();
                foreach (var d in entries) last[(d.PatientId, d.Tooth)] = d.Situation ?? "";
                var byPatient = last.GroupBy(x => x.Key.Patient).ToDictionary(g => g.Key, g => g.Select(x => x.Value).ToList());
                var ids = byPatient.Keys.ToList();
                var patients = await db.Patients.AsNoTracking().Where(p => ids.Contains(p.Id)).ToListAsync();
                return [.. patients.Select(p =>
                {
                    var teeth = byPatient[p.Id];
                    var carious = teeth.Count(s => s == "CARIE");
                    var lost = teeth.Count(s => s is "AUSENTE" or "EXTRACAO_INDICADA");
                    var filled = teeth.Count(s => s == "RESTAURADO");
                    return new Row(p.CreatedAt, new() { ["sex"] = Sex(p.Sex), ["ageBand"] = Band(Age(p.BirthDate, Format.Now)) }) { Person = p.Id }
                        .Set("cariados", carious).Set("perdidos", lost).Set("obturados", filled).Set("cpod", carious + lost + filled);
                })];
            }
            default:
            {
                var patients = await db.Patients.AsNoTracking().Where(p => p.Active).ToListAsync();
                var cids = (await db.Encounters.Where(e => e.Cid != null).Select(e => new { e.PatientId, e.Cid }).ToListAsync())
                    .ToLookup(e => e.PatientId, e => e.Cid!.ToUpperInvariant());
                return [.. patients.Select(p =>
                {
                    var age = Age(p.BirthDate, Format.Now);
                    bool Has(string pattern) => cids[p.Id].Any(c => System.Text.RegularExpressions.Regex.IsMatch(c, pattern));
                    return new Row(p.CreatedAt, new() { ["sex"] = Sex(p.Sex), ["district"] = p.District ?? "Não informado", ["ageBand"] = Band(age), ["ageSex"] = $"{Band(age)} · {Sex(p.Sex)}" }) { Person = p.Id }
                        .With("diabetes", Has("^E1[0-4]")).With("hipertensao", Has("^I1[0-5]")).With("gestante", p.Sex == "F" && Has("^(Z34|O)"));
                })];
            }
        }
    }

    // ---- cálculo ----
    private static bool RowFilter(string name, Row r) => name switch
    {
        "consulta" => r.Dim("kind") == "CONSULTA", "exame" => r.Dim("kind") == "EXAME", "naoConsulta" => r.Dim("kind") != "CONSULTA",
        "aberta" => r.Flags.Contains("open"), "consultaAberta" => r.Flags.Contains("open") && r.Dim("kind") == "CONSULTA",
        "exameAberta" => r.Flags.Contains("open") && r.Dim("kind") == "EXAME", "exameFila" => r.Dim("kind") == "EXAME",
        "valido" => r.Flags.Contains("valid"), "base" => r.Flags.Contains("base"), "consultaBase" => r.Flags.Contains("base") && r.Dim("kind") == "CONSULTA",
        "exameBase" => r.Flags.Contains("base") && r.Dim("kind") == "EXAME", "foraBasica" => r.Flags.Contains("base") && r.Dim("kind") == "CONSULTA" && r.Dim("unitType") != "UBS",
        "consultaValida" => r.Flags.Contains("valid") && r.Dim("kind") == "CONSULTA", "exameValido" => r.Flags.Contains("valid") && r.Dim("kind") == "EXAME",
        "gestantePac" => r.Flags.Contains("gestante"), "realizado" => r.Flags.Contains("done"),
        "materna" => r.Dim("template") == "SISPRENATAL", "crianca" => r.Dim("template") == "CRIANCA", "hiperdia" => r.Dim("template") == "HIPERDIA",
        _ => r.Flags.Contains(name),
    };

    private static readonly Dictionary<string, string[]> Order = new()
    {
        ["weekday"] = Weekdays, ["risk"] = ["Vermelho", "Laranja", "Amarelo", "Verde", "Azul", "Sem classificação"],
        ["prazo"] = ["No prazo", "Fora do prazo", "Sem classificação"], ["shift"] = ["Manhã", "Tarde", "Noite"],
    };
    private static readonly HashSet<string> Natural = ["ym", "year", "weekday", "risk", "hour", "ageBand", "ageSex", "priority", "shift", "prazo"];

    private static double Value(Row r, string? field) => r.Num.GetValueOrDefault(field ?? "one");

    private static double Compute(List<Row> rows, Measure m, ChartFilter f)
    {
        switch (m.Fn)
        {
            case "count": return rows.Count;
            case "sum": return rows.Sum(r => Value(r, m.F));
            case "avg": return rows.Count > 0 ? rows.Sum(r => Value(r, m.F)) / rows.Count : 0;
            case "pct":
                var based = rows.Where(r => r.Flags.Contains(m.Base ?? "base")).ToList();
                return based.Count > 0 ? (double)based.Count(r => r.Flags.Contains(m.Flag ?? "absent")) / based.Count * 100 : 0;
            case "distinct": return rows.Select(r => r.Person).Distinct().Count();
            case "perMonth": return rows.Sum(r => Value(r, m.F)) / Math.Max(1, (f.To - f.From).TotalDays / 30.4375);
            case "perDay": return rows.Sum(r => Value(r, m.F)) / Math.Max(1, (f.To - f.From).TotalDays);
            default: return 0;
        }
    }

    private static (List<string> Labels, List<Series> Series, bool Truncated) Group(List<Row> rows, Spec spec, ChartFilter f)
    {
        var dims = spec.GroupBy;
        if (dims.Length == 0) return (["Total"], [.. spec.Measures.Select(m => new Series(m.Name, [Round2(Compute(rows, m, f))]))], false);
        var groups = rows.GroupBy(r => string.Join(" · ", dims.Select(r.Dim))).ToDictionary(g => g.Key, g => g.ToList());
        var text = PtBr.CompareInfo;
        var order = Order.GetValueOrDefault(dims[0]);
        var byLabel = Comparer<string>.Create((a, b) =>
        {
            if (order is not null)
            {
                var i = Array.IndexOf(order, a.Split(" · ")[0]) - Array.IndexOf(order, b.Split(" · ")[0]);
                if (i != 0) return i;
            }
            return text.Compare(a, b);
        });
        var natural = dims.All(Natural.Contains);
        var keys = natural ? groups.Keys.Order(byLabel).ToList()
            : [.. groups.Keys.OrderByDescending(k => Compute(groups[k], spec.Measures[0], f)).ThenBy(k => k, byLabel)];
        var top = spec.Top ?? 10;
        var truncated = !natural && keys.Count > top;
        if (truncated) keys = keys[..top];
        return (keys, [.. spec.Measures.Select(m => new Series(m.Name, [.. keys.Select(k => Round2(Compute(groups[k], m, f)))]))], truncated);
    }

    private static string Method(Spec spec)
    {
        var measures = string.Join("; ", spec.Measures.Select(x => x.Fn switch
        {
            "count" => "contagem de registros", "sum" => $"soma de {x.F}", "avg" => $"média de {x.F}", "pct" => "percentual (faltas ÷ agendamentos realizados ou faltosos)",
            "distinct" => "contagem de usuários distintos", "perMonth" => $"média mensal de {x.F ?? "registros"}", _ => $"média diária de {x.F ?? "registros"}",
        }));
        var grouped = spec.GroupBy.Length > 0 ? $", agrupado por {string.Join(" e ", spec.GroupBy.Select(DimName))}" : "";
        var filtered = spec.RowFilter is null ? "" : $", considerando apenas registros do critério \"{spec.RowFilter}\"";
        return $"{measures}{grouped}{filtered}.";
    }

    private static string Number(double n) => n.ToString("#,##0.##", PtBr);

    private static string Summary(string title, List<string> labels, double[] values, string unit)
    {
        if (labels.Count == 0 || (labels.Count == 1 && labels[0] == "Total")) return $"{title}: {Number(values.Length > 0 ? values[0] : 0)}{unit}.";
        var (max, min) = (0, 0);
        for (var i = 0; i < values.Length; i++) { if (values[i] > values[max]) max = i; if (values[i] < values[min]) min = i; }
        return $"{title}. {labels.Count} categoria(s); total {Number(values.Sum())}{unit}. Maior: {labels[max]} ({Number(values[max])}{unit}); menor: {labels[min]} ({Number(values[min])}{unit}).";
    }

    public static async Task<ChartData> RunAsync(SaudeDb db, Spec spec, ChartFilter f)
    {
        var rows = (await LoadAsync(db, spec.Source, f, spec.NoPeriod))
            .Where(r => (spec.NoPeriod || (r.Date >= f.From && r.Date <= f.To)) && (f.UnitId is null || r.Unit == f.UnitId) && (f.SpecialtyId is null || r.Specialty == f.SpecialtyId));
        if (spec.RowFilter is not null) rows = rows.Where(r => RowFilter(spec.RowFilter, r));
        var (labels, series, truncated) = Group([.. rows], spec, f);
        var unit = spec.Unit ?? (spec.Measures[0].Fn == "pct" ? "%" : null);
        var type = spec.GroupBy.Length > 0 ? $"Gráfico por {string.Join(" e ", spec.GroupBy.Select(DimName))}" : "Indicador numérico";
        return new(spec.Id, spec.Title, spec.GroupBy.Length > 0 ? spec.Kind : "value", spec.GroupBy, labels, series, Round2(series[0].Values.Sum()), unit, truncated,
            new(SourceNames[spec.Source], type, Method(spec), spec.Note), Summary(spec.Title, labels, series[0].Values, unit ?? ""));
    }
}
