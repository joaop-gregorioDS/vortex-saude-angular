using System.Globalization;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;
using VortexSaude.Api.Domain;

namespace VortexSaude.Api.Features;

public sealed record Risk(string Name, string Color, string Text, int MaxWait);

/// <summary>Pronto Atendimento: recepção, classificação de risco (Manchester), fila, chamada no painel, início e fim do atendimento.</summary>
public static class ProntoEndpoints
{
    public static readonly Dictionary<int, Risk> Risks = new()
    {
        [1] = new("Vermelho · Emergência", "#dc2626", "#fff", 0),
        [2] = new("Laranja · Muito urgente", "#f97316", "#fff", 10),
        [3] = new("Amarelo · Urgente", "#facc15", "#422006", 60),
        [4] = new("Verde · Pouco urgente", "#16a34a", "#fff", 120),
        [5] = new("Azul · Não urgente", "#2563eb", "#fff", 240),
    };
    private static readonly string[] Open = ["AGUARDANDO", "TRIAGEM", "EM_ATENDIMENTO"];
    private static readonly string[] Clinical = ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO"];

    private static int Minutes(DateTime from, DateTime now) => (int)Math.Max(0, Rules.JsRound((now - from).TotalMinutes));
    private static string DisplayName(Patient p) => p.UseSocial && !string.IsNullOrEmpty(p.SocialName) ? p.SocialName : p.Name;
    private static string Initials(string name) => string.Join(' ', name.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Select(p => char.ToUpperInvariant(p[0]) + "."));

    private static async Task<JsonObject> PanelAsync(SaudeDb db)
    {
        var defaults = JsonSerializer.SerializeToNode(new
        {
            title = "Pronto Atendimento", template = "{iniciais}, dirija-se ao {setor}", newsSeconds = 8, color = "#e11d48", showInitialsOnly = true,
            news = new[] { "Vacinação contra a gripe: procure sua unidade de saúde.", "Mantenha o cartão SUS atualizado.", "Dengue: elimine água parada em casa." },
            sectors = new[] { "Triagem", "Consultório 1", "Consultório 2", "Sala de Medicação", "Odontologia", "Recepção" },
        })!.AsObject();
        try
        {
            if (JsonNode.Parse(await db.SettingAsync("panel.config", "{}")) is JsonObject configured)
                foreach (var (key, value) in configured) defaults[key] = value?.DeepClone();
        }
        catch (JsonException) { }
        return defaults;
    }

    /// <summary>Sinais vitais: aceita número ou texto numérico, como no formulário.</summary>
    private static Dictionary<string, object> ReadVitals(Input b)
    {
        var clean = new Dictionary<string, object>();
        if (b.Object("vitals") is not { } v) return clean;
        if (v.TryGetProperty("pa", out var pa))
        {
            var text = pa.ValueKind == JsonValueKind.String ? pa.GetString()! : null;
            if (text is null) b.Fail("vitals.pa", "Invalid input: expected string, received number");
            else if ((text.Length > 0 && !Regex.IsMatch(text, @"^\d{2,3}\s*[x/]\s*\d{2,3}$"))) b.Fail("vitals.pa", "Pressão arterial inválida (ex.: 120x80).");
            else if (text.Length > 0) clean["pa"] = text;
        }
        foreach (var (name, integer, min, max, message) in new[]
        {
            ("fc", true, 20d, 250d, "Frequência cardíaca inválida."), ("temp", false, 30d, 45d, "Temperatura inválida."),
            ("sat", false, 0d, 100d, "Saturação inválida."), ("dor", true, 0d, 10d, "Dor de 0 a 10."),
        })
        {
            if (!v.TryGetProperty(name, out var e)) continue;
            var n = e.ValueKind switch
            {
                JsonValueKind.Number => e.GetDouble(),
                JsonValueKind.True => 1,
                JsonValueKind.False or JsonValueKind.Null => 0,
                JsonValueKind.String => string.IsNullOrWhiteSpace(e.GetString()) ? 0 : double.TryParse(e.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var d) ? d : double.NaN,
                _ => double.NaN,
            };
            if (double.IsNaN(n)) b.Fail($"vitals.{name}", "Invalid input: expected number, received NaN");
            else if (integer && n != Math.Floor(n)) b.Fail($"vitals.{name}", "Invalid input: expected int, received number");
            else if (n < min || n > max) b.Fail($"vitals.{name}", message);
            else clean[name] = n;
        }
        return clean;
    }

    public static void MapPronto(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/pronto").RequireSession("pronto");

        group.MapGet("/fila", async (SaudeDb db) =>
        {
            var encounters = await db.Encounters.AsNoTracking().Where(e => Open.Contains(e.Status)).OrderBy(e => e.ArrivedAt).ToListAsync();
            var ids = encounters.Select(e => e.PatientId).ToList();
            var patients = await db.Patients.AsNoTracking().Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id);
            var now = Format.Now;
            var rows = encounters.Select(e =>
            {
                var r = e.RiskLevel is { } level ? Risks.GetValueOrDefault(level) : null;
                var wait = Minutes(e.ArrivedAt, now);
                var p = patients[e.PatientId];
                return new
                {
                    e.Id, e.PatientId, patient = DisplayName(p), age = Format.AgeOf(p.BirthDate), e.Status, risk = e.RiskLevel, riskName = r?.Name ?? "Aguardando classificação",
                    color = r?.Color ?? "#94a3b8", maxWait = r?.MaxWait, waitMin = wait, overdue = r is not null && wait > r.MaxWait, e.Complaint, e.ArrivedAt, professional = e.ProfessionalName, e.Sector,
                };
            }).OrderBy(r => r.Status == "EM_ATENDIMENTO" ? 1 : 0).ThenBy(r => r.risk ?? 9).ThenBy(r => r.ArrivedAt).ToList();
            var waiting = rows.Where(r => r.Status != "EM_ATENDIMENTO").ToList();
            return Results.Ok(new
            {
                rows,
                stats = new
                {
                    waiting = waiting.Count, inCare = rows.Count - waiting.Count, overdue = waiting.Count(r => r.overdue),
                    avgWaitMin = waiting.Count > 0 ? (int)Rules.JsRound(waiting.Average(r => r.waitMin)) : 0,
                    byRisk = Risks.Keys.Order().Select(k => new { risk = k, name = Risks[k].Name, color = Risks[k].Color, n = waiting.Count(r => r.risk == k) }),
                },
            });
        });

        group.MapGet("/config", async (SaudeDb db) => Results.Ok(new { risks = Risks.ToDictionary(r => r.Key.ToString(), r => r.Value), panel = await PanelAsync(db) }));

        group.MapGet("/{id}", async (string id, SaudeDb db) =>
        {
            var e = await db.Encounters.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (e is null) return ApiError.NotFound("Atendimento inexistente.");
            var p = await db.Patients.AsNoTracking().FirstAsync(x => x.Id == e.PatientId);
            return Results.Ok(new
            {
                e.Id, patient = p.Name, e.PatientId, age = Format.AgeOf(p.BirthDate), e.Status, risk = e.RiskLevel, e.Complaint,
                vitals = string.IsNullOrEmpty(e.Vitals) ? null : JsonNode.Parse(e.Vitals), e.Assessment, e.Plan, e.Cid, e.ArrivedAt, e.StartedAt, e.EndedAt,
            });
        });

        group.MapPost("/recepcao", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var patientId = b.Str("patientId", required: true);
            var complaint = b.Str("complaint", trim: true, max: 300);
            var type = b.OneOf("type", ["PA", "CONSULTA", "ENFERMAGEM"]) ?? "PA";
            if (b.Result is { } invalid) return invalid;
            var p = await db.Patients.AsNoTracking().FirstOrDefaultAsync(x => x.Id == patientId);
            if (p is null || !p.Active) return ApiError.Invalid("Paciente não encontrado ou inativo.");
            if (await db.Encounters.AnyAsync(e => e.PatientId == patientId && Open.Contains(e.Status))) return ApiError.Invalid("O paciente já está na fila de atendimento.");
            var unitId = await db.Units.Where(u => u.Type == "PA").Select(u => u.Id).FirstOrDefaultAsync();
            var encounter = new Encounter { Id = SaudeDb.NewId(), PatientId = patientId!, Type = type, UnitId = unitId, Complaint = Format.Blank(complaint), Status = "AGUARDANDO", ArrivedAt = Format.Now };
            db.Add(encounter);
            await db.SaveChangesAsync();
            var user = http.CurrentUser();
            await db.WriteAsync(user.Id, user.Name, "Encounter", encounter.Id, "INSERT", after: new { paciente = p.Name, tipo = type });
            return Results.Json(new { encounter.Id }, statusCode: 201);
        });

        group.MapPost("/{id}/triagem", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var risk = b.Int("risk", required: true, min: 1, max: 5, message: "Classificação de risco de 1 a 5.");
            var complaint = b.Str("complaint", trim: true);
            var vitals = ReadVitals(b);
            if (b.Result is { } invalid) return invalid;
            var e = await db.Encounters.FirstOrDefaultAsync(x => x.Id == id);
            if (e is null || !Open.Contains(e.Status) || e.Status == "EM_ATENDIMENTO") return ApiError.Invalid("Atendimento inexistente ou já iniciado.");
            var before = db.Scalars(e);
            e.Status = "TRIAGEM";
            e.RiskLevel = risk;
            e.Complaint = Format.Blank(complaint) ?? e.Complaint;
            e.Vitals = JsonSerializer.Serialize(vitals, new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
            e.TriagedAt = Format.Now;
            await db.SaveChangesAsync();
            var user = http.CurrentUser();
            await db.WriteAsync(user.Id, user.Name, "Encounter", id, "UPDATE", before, new { risco = risk });
            return Results.Ok(new { ok = true, risk = Risks[risk!.Value].Name });
        }).RequireRoles(Clinical);

        group.MapPost("/{id}/chamar", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var sector = b.Str("sector", min: 1) ?? "Consultório 1";
            var room = b.Str("room");
            if (b.Result is { } invalid) return invalid;
            var e = await db.Encounters.FirstOrDefaultAsync(x => x.Id == id);
            if (e is null || !Open.Contains(e.Status)) return ApiError.Invalid("Atendimento inexistente ou encerrado.");
            var sectors = (await PanelAsync(db))["sectors"]!.AsArray().Select(x => x!.GetValue<string>());
            if (!sectors.Contains(sector)) return ApiError.Invalid("Setor inexistente no painel.");
            var p = await db.Patients.AsNoTracking().FirstAsync(x => x.Id == e.PatientId);
            var call = new PanelCall { Id = SaudeDb.NewId(), PatientInitials = Initials(DisplayName(p)), Sector = sector, UnitId = e.UnitId, Room = Format.Blank(room), CalledAt = Format.Now };
            db.Add(call);
            e.Sector = sector;
            await db.SaveChangesAsync();
            var user = http.CurrentUser();
            await db.WriteAsync(user.Id, user.Name, "PanelCall", call.Id, "OTHER", after: new { evento = "Chamada no painel", setor = sector });
            return Results.Ok(new { ok = true, callId = call.Id });
        }).RequireRoles(Clinical);

        group.MapPost("/{id}/iniciar", async (string id, HttpContext http, SaudeDb db) =>
        {
            var e = await db.Encounters.FirstOrDefaultAsync(x => x.Id == id);
            if (e is null || e.Status is not ("AGUARDANDO" or "TRIAGEM")) return ApiError.Invalid("Atendimento inexistente ou já iniciado.");
            if (e.Type == "PA" && e.RiskLevel is null) return ApiError.Invalid("Classifique o risco do paciente antes de iniciar o atendimento.");
            var user = http.CurrentUser();
            e.Status = "EM_ATENDIMENTO";
            e.StartedAt = Format.Now;
            e.ProfessionalName = user.Name;
            await db.SaveChangesAsync();
            await db.WriteAsync(user.Id, user.Name, "Encounter", id, "UPDATE", after: new { status = "EM_ATENDIMENTO" });
            return Results.Ok(new { ok = true });
        }).RequireRoles(Clinical);

        group.MapPost("/{id}/finalizar", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var assessment = b.Str("assessment", required: true, trim: true, min: 3, minMessage: "Informe a avaliação.");
            var plan = b.Str("plan", required: true, trim: true, min: 3, minMessage: "Informe a conduta.");
            var cid = b.Str("cid");
            if (!string.IsNullOrEmpty(cid) && !Regex.IsMatch(cid, @"^[A-TV-Z]\d{2}(\.\d{1,2})?$")) b.Fail("cid", "CID inválido.");
            if (b.Result is { } invalid) return invalid;
            var e = await db.Encounters.FirstOrDefaultAsync(x => x.Id == id);
            if (e is null || e.Status != "EM_ATENDIMENTO") return ApiError.Invalid("Só é possível finalizar um atendimento em andamento.");
            e.Status = "FINALIZADO";
            e.EndedAt = Format.Now;
            e.Assessment = assessment;
            e.Plan = plan;
            e.Cid = Format.Blank(cid);
            await db.SaveChangesAsync();
            var user = http.CurrentUser();
            await db.WriteAsync(user.Id, user.Name, "Encounter", id, "UPDATE", after: new { status = "FINALIZADO" });
            return Results.Ok(new { ok = true });
        }).RequireRoles(Clinical);

        // painel de TV: público (sem login) e só com iniciais, sem dados pessoais
        app.MapGet("/api/painel/publico", async (SaudeDb db) =>
        {
            var cfg = await PanelAsync(db);
            var calls = await db.PanelCalls.AsNoTracking().OrderByDescending(c => c.CalledAt).Take(8).ToListAsync();
            return Results.Ok(new
            {
                title = cfg["title"], color = cfg["color"], news = cfg["news"], newsSeconds = cfg["newsSeconds"], template = cfg["template"],
                calls = calls.Select(c => new { c.Id, initials = c.PatientInitials, c.Sector, c.Room, c.CalledAt }),
            });
        });
    }
}
