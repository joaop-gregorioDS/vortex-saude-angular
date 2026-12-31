using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;
using VortexSaude.Api.Domain;

namespace VortexSaude.Api.Features;

/// <summary>Regulação: lista de espera com prioridade e posição, etapas, agendamento a partir da lista e ações do regulador.</summary>
public static class RegulacaoEndpoints
{
    private sealed record Names(Dictionary<string, string> Specialties, Dictionary<string, string> Procedures, Dictionary<string, string> Units)
    {
        public string Destination(WaitlistEntry e) =>
            Format.Blank(Specialties.Name(e.SpecialtyId, "")) ?? Format.Blank(Procedures.Name(e.ProcedureCode, "")) ?? "—";
        public string Origin(WaitlistEntry e) => Units.Name(e.OriginUnit);
    }

    private static async Task<Names> NamesAsync(SaudeDb db) => new(await db.SpecialtyNamesAsync(), await db.ProcedureNamesAsync(), await db.UnitNamesAsync());
    private static string? Q(HttpContext http, string name) => Format.Blank(http.Request.Query[name].ToString());

    public static void MapRegulacao(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/regulacao").RequireSession("regulacao");

        group.MapGet("/resumo", async (HttpContext http, SaudeDb db) =>
        {
            var open = await db.WaitlistEntries.AsNoTracking().Where(w => w.Status == "AGUARDANDO" || w.Status == "REGULADO").ToListAsync();
            var names = await NamesAsync(db);
            var bySpecialty = open.Where(e => !string.IsNullOrEmpty(e.SpecialtyId)).GroupBy(e => e.SpecialtyId!)
                .Select(g => new { name = names.Specialties.Name(g.Key, g.Key), n = g.Count() }).OrderByDescending(x => x.n);
            var byProcedure = open.Where(e => !string.IsNullOrEmpty(e.ProcedureCode)).GroupBy(e => e.ProcedureCode!)
                .Select(g => new { name = names.Procedures.Name(g.Key, g.Key), n = g.Count() }).OrderByDescending(x => x.n);
            return Results.Ok(new { total = open.Count, bySpecialty, byProcedure, pendingForRegulator = await Waitlist.PendingForRegulatorAsync(db, http.CurrentUser()) });
        });

        group.MapGet("/situacoes", async (SaudeDb db) =>
            (await db.WaitlistSituations.AsNoTracking().Where(s => s.Active).OrderBy(s => s.Name).ToListAsync()).Select(s => db.Scalars(s)));

        group.MapGet("/fila", async (HttpContext http, SaudeDb db) =>
        {
            var userId = http.CurrentUser().Id;
            var viewer = await db.Users.AsNoTracking().FirstAsync(u => u.Id == userId);
            var rows = await Waitlist.ListAsync(db, new(Q(http, "kind"), Q(http, "status"), Q(http, "situation"), Q(http, "specialtyId"), Viewer: viewer));
            var names = await NamesAsync(db);
            var patients = await db.PatientNamesAsync(rows.Select(r => r.Entry.PatientId));
            var term = (Q(http, "q") ?? "").Trim().ToLowerInvariant();
            var now = Format.Now;
            return Results.Ok(rows.Where(r => term.Length == 0 || patients.Name(r.Entry.PatientId).ToLowerInvariant().Contains(term)).Take(200).Select(r =>
            {
                var e = r.Entry;
                return new { e.Id, r.Position, e.PatientId, patient = patients.Name(e.PatientId), e.Kind, destination = names.Destination(e), e.Priority, criterion = e.PriorityCriterion, e.Status, e.Situation, origin = names.Origin(e), e.RequestedAt, waitingDays = (int)Math.Floor((now - e.RequestedAt).TotalDays) };
            }));
        });

        group.MapGet("/fila/{id}", async (string id, SaudeDb db) =>
        {
            var e = await db.WaitlistEntries.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (e is null) return ApiError.NotFound("Lista de espera inexistente.");
            var patient = await db.Patients.Where(p => p.Id == e.PatientId).Select(p => p.Name).FirstAsync();
            var stages = await db.WaitlistStages.AsNoTracking().Where(s => s.EntryId == id).OrderBy(s => s.At).ToListAsync();
            var names = await NamesAsync(db);
            var position = (await Waitlist.ListAsync(db, new(SpecialtyId: e.SpecialtyId, ProcedureCode: e.ProcedureCode))).FirstOrDefault(r => r.Entry.Id == id)?.Position ?? 0;
            var days = Waitlist.StageDurations(stages);
            return Results.Ok(new
            {
                e.Id, e.PatientId, patient, e.Kind, destination = names.Destination(e), e.SpecialtyId, e.ProcedureCode, e.Priority, criterion = e.PriorityCriterion, e.Status, e.Situation, position,
                origin = names.Origin(e), e.RequestedAt, e.Justification, e.Cid,
                stages = stages.Select((s, i) => new { s.Id, s.Situation, s.At, s.Responsible, s.Priority, s.Justification, s.Observation, days = days[i] }),
            });
        });

        group.MapPost("/inscricoes", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var patientId = b.Str("patientId", required: true);
            var kind = b.OneOf("kind", ["CONSULTA", "EXAME", "PROCEDIMENTO"]);
            var (specialtyId, code) = (b.Str("specialtyId", nullable: true), b.Str("procedureCode", nullable: true));
            var priority = b.Int("priority", min: 1, max: 4);
            var (originUnit, cid, justification) = (b.Str("originUnit", nullable: true), b.Str("cid"), b.Str("justification"));
            var (isReturn, notes) = (b.Bool("isReturn") ?? false, b.Str("notes"));
            if (b.Result is { } invalid) return invalid;
            var user = http.CurrentUser();
            var (errors, entry, locked) = await Waitlist.EnrollAsync(db, new(patientId!, kind, specialtyId, code, priority, originUnit ?? user.UnitId, cid, justification, isReturn, notes, user.Role, user.Name));
            if (entry is null) return Results.Json(new { error = string.Join(" ", errors), errors }, statusCode: 422);
            await db.WriteAsync(user.Id, user.Name, "WaitlistEntry", entry.Id, "INSERT", after: new { kind = entry.Kind, prioridade = entry.Priority });
            return Results.Json(new { entry.Id, entry.Priority, locked }, statusCode: 201);
        });

        group.MapPost("/fila/{id}/etapas", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var situation = b.Str("situation", required: true);
            var (justification, observation) = (b.Str("justification"), b.Str("observation"));
            var priority = b.Int("priority", min: 1, max: 4);
            if (b.Result is { } invalid) return invalid;
            var user = http.CurrentUser();
            if (await Waitlist.MoveStageAsync(db, id, situation!, user.Role, user.Name, justification, observation, priority) is { } error) return ApiError.Invalid(error);
            await db.WriteAsync(user.Id, user.Name, "WaitlistEntry", id, "UPDATE", after: new { etapa = situation });
            return Results.Ok(new { ok = true });
        });

        group.MapPost("/fila/{id}/agendar", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var agendaId = b.Str("agendaId", required: true);
            var time = b.Matching("time", @"^\d{2}:\d{2}$", required: true);
            if (b.Result is { } invalid) return invalid;
            var user = http.CurrentUser();
            var (errors, appointmentId, linked) = await Waitlist.ScheduleAsync(db, id, agendaId!, time!, user.Name, user.Role);
            if (appointmentId is null) return Results.Json(new { error = string.Join(" ", errors), errors }, statusCode: 422);
            await db.WriteAsync(user.Id, user.Name, "Appointment", appointmentId, "INSERT", after: new { origem = "lista de espera", lista = id });
            return Results.Ok(new { appointmentId, linked });
        });

        group.MapGet("/fila/{id}/agendas", async (string id, SaudeDb db) =>
        {
            var e = await db.WaitlistEntries.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (e is null) return ApiError.NotFound("Lista de espera inexistente.");
            var today = Format.Now.Date;
            var query = db.Agenda.AsNoTracking().Where(a => a.Status == "ATIVA" && a.Date >= today);
            if (!string.IsNullOrEmpty(e.SpecialtyId)) query = query.Where(a => a.SpecialtyId == e.SpecialtyId);
            if (!string.IsNullOrEmpty(e.DestUnit)) query = query.Where(a => a.UnitId == e.DestUnit);
            var agendas = await query.OrderBy(a => a.Date).ThenBy(a => a.StartTime).Take(12).ToListAsync();
            var ids = agendas.Select(a => a.Id).ToList();
            var used = await db.Appointments.Where(x => ids.Contains(x.AgendaId!) && x.Status != "CANCELADO").GroupBy(x => x.AgendaId!).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N);
            var professionals = await db.ProfessionalNamesAsync();
            return Results.Ok(agendas.Select(a => new { a.Id, a.Date, professional = professionals.Name(a.ProfessionalId), free = Math.Max(0, a.Slots - a.Reserved - used.GetValueOrDefault(a.Id)) }).Where(a => a.free > 0));
        });

        group.MapGet("/criterios", async (SaudeDb db) => await Waitlist.CriteriaAsync(db));

        group.MapPost("/fila/{id}/criterio", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var criterion = b.Str("criterion", required: true, nullable: true);
            if (b.Result is { } invalid) return invalid;
            var e = await db.WaitlistEntries.FirstOrDefaultAsync(x => x.Id == id);
            if (e is null) return ApiError.Invalid("Lista de espera inexistente.");
            if (!string.IsNullOrEmpty(criterion) && !(await Waitlist.CriteriaAsync(db)).Contains(criterion)) return ApiError.Invalid("Critério de prioridade inválido.");
            e.PriorityCriterion = Format.Blank(criterion);
            db.Add(new WaitlistStage { Id = SaudeDb.NewId(), EntryId = id, Situation = e.Situation, At = Format.Now, Responsible = http.CurrentUser().Name, Priority = e.Priority, Observation = e.PriorityCriterion is null ? "Critério adicional removido" : $"Critério adicional de prioridade: {criterion}" });
            await db.SaveChangesAsync();
            return Results.Ok(new { ok = true });
        }).RequireRoles(Roles.Managers);

        group.MapPost("/ordenar", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var ids = b.Strings("ids", required: true, min: 1);
            if (b.Result is { } invalid) return invalid;
            ids ??= [];
            if (ids.Distinct().Count() != ids.Count) return ApiError.Invalid("A lista de ordenação tem itens repetidos.");
            var entries = await db.WaitlistEntries.Where(w => ids.Contains(w.Id)).ToListAsync();
            if (entries.Count != ids.Count) return ApiError.Invalid("Há solicitações inexistentes na ordenação.");
            foreach (var e in entries) e.ManualOrder = ids.IndexOf(e.Id) + 1;
            await db.SaveChangesAsync();
            return Results.Ok(new { ok = true });
        }).RequireRoles(Roles.Managers);
    }
}
