using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;
using VortexSaude.Api.Domain;
using static VortexSaude.Api.Domain.Rules;

namespace VortexSaude.Api.Features;

/// <summary>Agendamento: agendas, grade de horários, validação, marcação, cancelamento, regras por horário, grupos, sobras e comprovante.</summary>
public static class AgendaEndpoints
{
    private static string? Q(this HttpContext http, string name) => Format.Blank(http.Request.Query[name].ToString());

    private static async Task<(BookInput? Input, IResult? Invalid)> ReadBookingAsync(HttpContext http)
    {
        var b = await Input.ReadAsync(http);
        var agendaId = b.Str("agendaId", required: true);
        var time = b.Matching("time", @"^\d{2}:\d{2}$", required: true);
        var patientId = b.Str("patientId", required: true);
        var user = http.CurrentUser();
        var input = new BookInput(agendaId ?? "", time ?? "", patientId ?? "")
        {
            OriginUnitId = b.Str("originUnitId", nullable: true), ProcedureCode = b.Str("procedureCode", nullable: true), Encaixe = b.Bool("encaixe") ?? false,
            ReasonId = b.Str("reasonId", nullable: true), UserGroupId = b.Str("userGroupId", nullable: true), RiskLevel = b.Str("riskLevel", nullable: true),
            Qty = b.Int("qty"), Priority = b.Int("priority", min: 1, max: 4), Span = b.Int("span"), Override = (b.Bool("override") ?? false) && Roles.Managers.Contains(user.Role),
            EsusLocal = b.Str("esusLocal", nullable: true), AgreementId = b.Str("agreementId", nullable: true), Role = user.Role, By = user.Name, AccessUnitId = user.UnitId,
        };
        return b.Result is { } invalid ? (null, invalid) : (input, null);
    }

    private static object RuleError(List<string> errors) => new { error = string.Join(" ", errors), errors };

    public static void MapAgenda(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/agenda").RequireSession("agenda");

        group.MapGet("/agendas", async (HttpContext http, SaudeDb db) =>
        {
            var from = http.Q("from") is { } f ? Day(f) : Format.Now.Date;
            var to = http.Q("to") is { } t ? Day(t) : from.AddDays(13);
            var (start, end) = (from.Date, to.Date.AddDays(1));
            var (specialtyId, unitId, professionalId) = (http.Q("specialtyId"), http.Q("unitId"), http.Q("professionalId"));
            var query = db.Agenda.AsNoTracking().Where(a => a.Date >= start && a.Date < end);
            if (specialtyId is not null) query = query.Where(a => a.SpecialtyId == specialtyId);
            if (unitId is not null) query = query.Where(a => a.UnitId == unitId);
            if (professionalId is not null) query = query.Where(a => a.ProfessionalId == professionalId);
            var agendas = await query.OrderBy(a => a.Date).ThenBy(a => a.StartTime).Take(300).ToListAsync();
            var ids = agendas.Select(a => a.Id).ToList();
            var used = await db.Appointments.Where(x => ids.Contains(x.AgendaId!) && x.Status != "CANCELADO").GroupBy(x => x.AgendaId!).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N);
            var professionals = await db.ProfessionalNamesAsync();
            var specialties = await db.SpecialtyNamesAsync();
            var units = await db.UnitNamesAsync();
            var rows = new List<object>();
            foreach (var a in agendas)
            {
                var n = used.GetValueOrDefault(a.Id);
                var holiday = await db.HolidayForAsync(a.Date, a.UnitId, "AGENDAMENTO", a.IgnoreHoliday);
                rows.Add(new { a.Id, a.Date, a.StartTime, a.IntervalMin, a.Slots, a.Reserved, used = n, free = Math.Max(0, a.Slots - a.Reserved - n), professional = professionals.Name(a.ProfessionalId), specialty = specialties.Name(a.SpecialtyId), unit = units.Name(a.UnitId), a.Room, a.Status, holiday = holiday?.Description });
            }
            return Results.Ok(rows);
        });

        group.MapGet("/agendas/{id}", async (string id, SaudeDb db) =>
        {
            var data = await Booking.LoadAsync(db, id);
            if (data is null) return ApiError.NotFound("Agenda inexistente.");
            var a = data.Agenda;
            var appointments = data.Appointments.OrderBy(x => x.Time, StringComparer.Ordinal).ToList();
            var names = await db.PatientNamesAsync(appointments.Select(x => x.PatientId));
            var times = SlotTimes(a.StartTime, a.Slots, a.IntervalMin);
            var live = appointments.Where(x => x.Status != "CANCELADO").ToList();
            var byTime = new Dictionary<string, Appointment>();
            foreach (var x in live.Where(x => !x.IsEncaixe)) byTime[x.Time] = x;
            var covered = Covered(times, live.Where(x => !x.IsEncaixe));
            var technical = times.Skip(Math.Max(0, times.Count - a.Reserved)).ToHashSet();
            var reserves = new Dictionary<string, AgendaReserve>();
            foreach (var r in data.Reserves) reserves[r.Time] = r;

            var holiday = await db.HolidayForAsync(a.Date, a.UnitId, "AGENDAMENTO", a.IgnoreHoliday);
            var block = await db.BlockForAsync(a);
            var rules = await db.SlotRules.AsNoTracking().Where(r => r.AgendaId == id).OrderBy(r => r.Time).ThenBy(r => r.Turn).ToListAsync();
            var slots = new List<object>();
            foreach (var t in times)
            {
                var ap = byTime.GetValueOrDefault(t);
                var blocked = await db.BlockForAsync(a, t) is not null;
                var state = ap is not null || covered.Contains(t) ? "OCUPADO" : reserves.ContainsKey(t) ? "RESERVADO" : technical.Contains(t) ? "RESERVA_TECNICA" : blocked ? "BLOQUEADO" : "LIVRE";
                slots.Add(new { time = t, state, appointment = ap is null ? null : new { ap.Id, patient = names.Name(ap.PatientId), ap.PatientId, ap.Status, protocol = ap.Notes, ap.Auto, ap.UserGroupId }, reserve = reserves.GetValueOrDefault(t)?.Reason.Name });
            }

            var capacity = Math.Max(0, a.Slots - a.Reserved);
            var usedSlots = Math.Min(capacity, covered.Count);
            var turns = new[] { "Manhã", "Tarde", "Noite" }.Select(turn =>
            {
                var ts = times.Where(x => (string.CompareOrdinal(x, "12:00") < 0 ? "Manhã" : string.CompareOrdinal(x, "18:00") < 0 ? "Tarde" : "Noite") == turn).ToList();
                return new { turn, slots = ts.Count, used = ts.Count(covered.Contains), free = ts.Count(x => !covered.Contains(x)) };
            }).Where(x => x.slots > 0);
            var unit = await db.Units.Where(x => x.Id == a.UnitId).Select(x => x.Name).FirstOrDefaultAsync();
            var professional = await db.Professionals.Where(x => x.Id == a.ProfessionalId).Select(x => x.Name).FirstAsync();
            var specialty = await db.Specialties.Where(x => x.Id == a.SpecialtyId).Select(x => x.Name).FirstAsync();
            return Results.Ok(new
            {
                a.Id, a.Date, a.StartTime, a.IntervalMin, professional, specialty, unit = unit ?? "—", a.UnitId, a.Room, a.Status, a.Obs, a.AllowEncaixe,
                holiday = holiday?.Description, block = block is null ? null : new { block.Reason, block.TimeFrom, block.TimeTo }, slots,
                encaixes = live.Where(x => x.IsEncaixe).Select(x => new { x.Id, x.Time, patient = names.Name(x.PatientId), auth = x.EncaixeAuth }),
                rules = rules.Select(r => db.Scalars(r)),
                capacity = new { agendaId = id, a.Date, capacity, reserved = a.Reserved, used = usedSlots, encaixes = live.Count(x => x.IsEncaixe), available = Math.Max(0, capacity - usedSlots), turns },
            });
        });

        group.MapGet("/calendar", async (HttpContext http, SaudeDb db) =>
        {
            var q = Input.Query(http);
            var (y, m) = (q.Coerce("year", required: true, min: 1, max: 9998), q.Coerce("month", required: true, min: 1, max: 12));
            if (q.Result is { } invalid) return invalid;
            var (year, month) = (y!.Value, m!.Value);
            var from = new DateTime(year, month, 1);
            var to = from.AddMonths(1);
            var (specialtyId, unitId) = (http.Q("specialtyId"), http.Q("unitId"));
            var query = db.Agenda.AsNoTracking().Where(a => a.Date >= from && a.Date < to);
            if (specialtyId is not null) query = query.Where(a => a.SpecialtyId == specialtyId);
            if (unitId is not null) query = query.Where(a => a.UnitId == unitId);
            var agendas = await query.ToListAsync();
            var ids = agendas.Select(a => a.Id).ToList();
            var used = await db.Appointments.Where(x => ids.Contains(x.AgendaId!) && x.Status != "CANCELADO").GroupBy(x => x.AgendaId!).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N);
            var professionals = await db.ProfessionalNamesAsync();
            var days = Enumerable.Range(1, DateTime.DaysInMonth(year, month)).ToDictionary(d => d.ToString(), _ => new CalendarDay());
            foreach (var a in agendas)
            {
                var entry = days[a.Date.Day.ToString()];
                var holiday = await db.HolidayForAsync(a.Date, a.UnitId, "AGENDAMENTO", a.IgnoreHoliday);
                var block = await db.BlockForAsync(a);
                if (holiday is not null) entry.Holiday = holiday.Description;
                if (block is not null) entry.Blocked = block.Reason;
                entry.Total += a.Slots - a.Reserved;
                if (holiday is null && block is null) entry.Free += Math.Max(0, a.Slots - a.Reserved - used.GetValueOrDefault(a.Id));
                var name = professionals.Name(a.ProfessionalId);
                if (!entry.Professionals.Contains(name)) entry.Professionals.Add(name);
            }
            return Results.Ok(days);
        });

        group.MapPost("/validate", async (HttpContext http, SaudeDb db) =>
        {
            var (input, invalid) = await ReadBookingAsync(http);
            if (invalid is not null) return invalid;
            var v = await Booking.ValidateAsync(db, input!);
            return Results.Ok(new { blocks = v.Blocks, warns = v.Warns, ok = v.Blocks.Count == 0 });
        });

        group.MapPost("/book", async (HttpContext http, SaudeDb db) =>
        {
            var (input, invalid) = await ReadBookingAsync(http);
            if (invalid is not null) return invalid;
            var r = await Booking.BookAsync(db, input!);
            if (!r.Ok) return Results.Json(new { error = string.Join(" ", r.Errors), errors = r.Errors, warns = r.Warns }, statusCode: 422);
            var user = http.CurrentUser();
            var row = db.Scalars(r.Appointment!);
            await db.WriteAsync(user.Id, user.Name, "Appointment", r.Appointment!.Id, "INSERT", after: row);
            return Results.Json(new { appointment = row, warns = r.Warns, needsAuth = r.NeedsAuth }, statusCode: 201);
        });

        group.MapGet("/appointments", async (HttpContext http, SaudeDb db) =>
        {
            if (http.Q("patientId") is { } patientId) return Results.Ok(await HistoryAsync(db, patientId));
            var date = (http.Q("date") is { } d ? Day(d) : Format.Now).Date;
            var next = date.AddDays(1);
            var professionalId = http.Q("professionalId");
            var query = db.Appointments.AsNoTracking().Where(a => a.Date >= date && a.Date < next && a.Status != "CANCELADO");
            if (professionalId is not null) query = query.Where(a => a.Agenda != null && a.Agenda.ProfessionalId == professionalId);
            var list = await query.OrderBy(a => a.Time).ToListAsync();
            var names = await db.PatientNamesAsync(list.Select(a => a.PatientId));
            return Results.Ok(list.Select(a => new { a.Id, a.Time, a.Status, patient = names.Name(a.PatientId), protocol = a.Notes }));
        });

        group.MapPost("/appointments/{id}/cancel", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var reason = b.Str("reason", required: true, min: 1, minMessage: "Informe o motivo do cancelamento.");
            if (b.Result is { } invalid) return invalid;
            var user = http.CurrentUser();
            var (error, returned) = await Booking.CancelAsync(db, id, reason!, user.Name);
            if (error is not null) return ApiError.Invalid(error);
            await db.WriteAsync(user.Id, user.Name, "Appointment", id, "UPDATE", after: new { cancelado = true, motivo = reason });
            return Results.Ok(new { ok = true, returnedToWaitlist = returned });
        });

        group.MapPost("/appointments/{id}/status", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var status = b.OneOf("status", ["CONFIRMADO", "ATENDIDO", "FALTOU"], required: true);
            if (b.Result is { } invalid) return invalid;
            var ap = await db.Appointments.FirstOrDefaultAsync(x => x.Id == id);
            if (ap is null || ap.Status == "CANCELADO") return ApiError.Invalid("Agendamento inexistente ou cancelado.");
            ap.Status = status!;
            await db.SaveChangesAsync();
            await Booking.EventAsync(db, id, "STATUS", $"Situação: {status}", http.CurrentUser().Name);
            return Results.Ok(new { ok = true });
        });

        group.MapGet("/appointments/{id}/voucher", async (string id, SaudeDb db) =>
        {
            if (!await Booking.CanPrintVoucherAsync(db, id)) return ApiError.Invalid("Comprovante indisponível: encaixe ainda não autorizado.");
            return await Voucher.DataAsync(db, id) is { } v ? Results.Ok(v) : ApiError.NotFound("Agendamento inexistente.");
        });

        group.MapGet("/leftovers", async (HttpContext http, SaudeDb db) =>
        {
            var from = (http.Q("from") is { } f ? Day(f) : Format.Now).Date;
            var query = db.Agenda.AsNoTracking().Where(a => a.Status == "ATIVA" && a.Date >= from);
            if (http.Q("to") is { } t) { var end = Day(t).Date.AddDays(1); query = query.Where(a => a.Date < end); }
            if (http.Q("unitId") is { } unitId) query = query.Where(a => a.UnitId == unitId);
            if (http.Q("specialtyId") is { } specialtyId) query = query.Where(a => a.SpecialtyId == specialtyId);
            var agendas = await query.OrderBy(a => a.Date).ThenBy(a => a.StartTime).ToListAsync();
            var origin = http.Q("originUnitId");
            var role = http.CurrentUser().Role;
            var units = await db.UnitNamesAsync();
            var specialties = await db.SpecialtyNamesAsync();
            var professionals = await db.ProfessionalNamesAsync();
            var rows = new List<object>();
            foreach (var a in agendas)
            {
                var restrictOrigin = Csv(a.RestrictOrigin);
                if (restrictOrigin.Length > 0 && (origin is null || !restrictOrigin.Contains(origin))) continue;
                if (!string.IsNullOrEmpty(a.RestrictRoles) && !Csv(a.RestrictRoles).Contains(role)) continue;
                var times = await Booking.FreeTimesAsync(db, a.Id);
                if (times.Count > 0) rows.Add(new { agendaId = a.Id, date = a.Date.Ymd(), unit = units.Name(a.UnitId), specialty = specialties.Name(a.SpecialtyId), professional = professionals.Name(a.ProfessionalId), a.Room, free = times.Count, times, control = a.Slots > 1 ? "QUANTIDADE_POR_TEMPO" : "TEMPO" });
            }
            return Results.Ok(rows);
        });

        group.MapGet("/agendas/{id}/rules", async (string id, SaudeDb db) =>
            (await db.SlotRules.AsNoTracking().Where(r => r.AgendaId == id).OrderBy(r => r.Time).ThenBy(r => r.Turn).ToListAsync()).Select(r => db.Scalars(r)));

        group.MapPost("/agendas/{id}/rules", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var (time, turn, reasonId) = (b.Str("time"), b.Str("turn"), b.Str("reasonId"));
            var (codes, access, roles, origins) = (b.Strings("procedureCodes"), b.Str("access"), b.Strings("roles"), b.Strings("originUnits"));
            if (b.Result is { } invalid) return invalid;
            var a = await db.Agenda.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (a is null) return ApiError.Invalid("Agenda inexistente.");
            (time, turn, reasonId) = (Format.Blank(time), Format.Blank(turn), Format.Blank(reasonId));
            if (time is not null && turn is not null) return ApiError.Invalid("Informe o horário ou o turno, não os dois.");
            if (time is not null && !SlotTimes(a.StartTime, a.Slots, a.IntervalMin).Contains(time)) return ApiError.Invalid($"O horário {time} não existe nesta agenda.");
            if (turn is not null && turn is not ("MANHA" or "TARDE" or "NOITE")) return ApiError.Invalid("Turno inválido (MANHA, TARDE ou NOITE).");
            access = Format.Blank(access) ?? "AMBOS";
            if (access is not ("INTERNO" or "EXTERNO" or "AMBOS")) return ApiError.Invalid("Tipo de acesso inválido (INTERNO, EXTERNO ou AMBOS).");
            if (reasonId is not null && !await db.VisitReasons.AnyAsync(r => r.Id == reasonId && r.Active)) return ApiError.Invalid("Motivo de atendimento inexistente ou inativo.");
            foreach (var c in codes ?? []) if (!await db.Procedures.AnyAsync(p => p.Code == c)) return ApiError.Invalid($"Procedimento/exame inexistente: {c}.");
            foreach (var u in origins ?? []) if (!await db.Units.AnyAsync(x => x.Id == u)) return ApiError.Invalid("Unidade de origem inexistente.");
            var rule = await db.SlotRules.FirstOrDefaultAsync(r => r.AgendaId == id && r.Time == time && r.Turn == turn);
            if (rule is null) { rule = new SlotRule { Id = SaudeDb.NewId(), AgendaId = id }; db.Add(rule); }
            string? Join(List<string>? list) => list is { Count: > 0 } ? string.Join(',', list) : null;
            rule.Time = time; rule.Turn = turn; rule.ReasonId = reasonId; rule.ProcedureCodes = Join(codes); rule.ProcedureGroupId = null;
            rule.Access = access; rule.Roles = Join(roles); rule.OriginUnits = Join(origins); rule.Regions = null;
            await db.SaveChangesAsync();
            return Results.Json(db.Scalars(rule), statusCode: 201);
        }).RequireRoles(Roles.Managers);

        group.MapDelete("/rules/{ruleId}", async (string ruleId, SaudeDb db) =>
            await db.SlotRules.Where(r => r.Id == ruleId).ExecuteDeleteAsync() > 0 ? Results.Ok(new { ok = true }) : ApiError.NotFound("Regra inexistente.")).RequireRoles(Roles.Managers);

        group.MapGet("/reasons", async (SaudeDb db) => (await db.VisitReasons.AsNoTracking().OrderBy(r => r.Name).ToListAsync()).Select(r => db.Scalars(r)));

        group.MapPost("/reasons", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var name = b.Str("name", required: true)?.Trim();
            if (b.Result is { } invalid) return invalid;
            if (name!.Length == 0) return ApiError.Invalid("Informe o nome do motivo de atendimento.");
            if (await db.VisitReasons.AnyAsync(r => r.Name == name)) return ApiError.Invalid("Já existe um motivo com este nome.");
            var reason = new VisitReason { Id = SaudeDb.NewId(), Name = name, Active = true };
            db.Add(reason);
            await db.SaveChangesAsync();
            return Results.Json(db.Scalars(reason), statusCode: 201);
        }).RequireRoles(Roles.Managers);

        group.MapGet("/groups", async (SaudeDb db) =>
            await db.UserGroups.OrderBy(g => g.Name).Select(g => new { g.Id, g.Name, g.Active, members = g.UserGroupMembers.Count }).ToListAsync());

        group.MapPost("/groups", async (HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var name = b.Str("name", required: true)?.Trim();
            if (b.Result is { } invalid) return invalid;
            if (name!.Length == 0) return ApiError.Invalid("Informe o nome do grupo.");
            if (await db.UserGroups.AnyAsync(g => g.Name == name)) return ApiError.Invalid("Já existe um grupo com este nome.");
            var userGroup = new UserGroup { Id = SaudeDb.NewId(), Name = name, Active = true };
            db.Add(userGroup);
            await db.SaveChangesAsync();
            return Results.Json(db.Scalars(userGroup), statusCode: 201);
        }).RequireRoles(Roles.Managers);

        group.MapGet("/groups/{id}/members", async (string id, SaudeDb db) =>
            (await MembersAsync(db, id)).Select(m => new { patientId = m.Id, m.Name }));

        group.MapPost("/groups/{id}/members", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var patientId = b.Str("patientId", required: true);
            if (b.Result is { } invalid) return invalid;
            var g = await db.UserGroups.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (g is null) return ApiError.Invalid("Grupo inexistente.");
            if (!g.Active) return ApiError.Invalid("Grupo inativo.");
            if (!await db.Patients.AnyAsync(p => p.Id == patientId)) return ApiError.Invalid("Paciente não encontrado.");
            if (await db.UserGroupMembers.AnyAsync(m => m.GroupId == id && m.PatientId == patientId)) return ApiError.Invalid("O paciente já integra o grupo.");
            db.Add(new UserGroupMember { Id = SaudeDb.NewId(), GroupId = id, PatientId = patientId! });
            await db.SaveChangesAsync();
            return Results.Json(new { ok = true }, statusCode: 201);
        }).RequireRoles(Roles.Managers);

        // agenda todos os integrantes na mesma agenda; se algum falhar, desfaz os demais
        group.MapPost("/groups/{id}/book", async (string id, HttpContext http, SaudeDb db) =>
        {
            var b = await Input.ReadAsync(http);
            var agendaId = b.Str("agendaId", required: true);
            if (b.Result is { } invalid) return invalid;
            var user = http.CurrentUser();
            var g = await db.UserGroups.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
            if (g is null) return ApiError.Invalid("Grupo inexistente.");
            if (!g.Active) return ApiError.Invalid("Grupo inativo.");
            var members = await MembersAsync(db, id);
            if (members.Count == 0) return ApiError.Invalid("O grupo não tem integrantes.");
            var times = await Booking.FreeTimesAsync(db, agendaId!);
            if (times.Count < members.Count) return ApiError.Invalid($"A agenda tem {times.Count} vaga(s) livre(s) para {members.Count} integrante(s).");
            var done = new List<string>();
            for (var i = 0; i < members.Count; i++)
            {
                var r = await Booking.BookAsync(db, new BookInput(agendaId!, times[i], members[i].Id) { Role = user.Role, By = user.Name, UserGroupId = id });
                if (!r.Ok)
                {
                    foreach (var made in done) await Booking.CancelAsync(db, made, "Agendamento do grupo desfeito: um integrante não pôde ser agendado.", user.Name, enforceDeadline: false, returnToWaitlist: false);
                    return ApiError.Invalid($"{members[i].Name}: {string.Join(" ", r.Errors)}");
                }
                done.Add(r.Appointment!.Id);
            }
            return Results.Ok(new { appointmentIds = done });
        });
    }

    private static async Task<List<(string Id, string Name)>> MembersAsync(SaudeDb db, string groupId)
    {
        var ids = await db.UserGroupMembers.Where(m => m.GroupId == groupId).Select(m => m.PatientId).ToListAsync();
        var patients = await db.Patients.Where(p => ids.Contains(p.Id)).OrderBy(p => p.Name).Select(p => new { p.Id, p.Name }).ToListAsync();
        return [.. patients.Select(p => (p.Id, p.Name))];
    }

    private static async Task<object> HistoryAsync(SaudeDb db, string patientId)
    {
        var on = await db.SettingNumAsync("agenda.historyVoucher", 1) == 1;
        var list = await db.Appointments.AsNoTracking().Where(a => a.PatientId == patientId).OrderByDescending(a => a.Date).ToListAsync();
        var ids = list.Select(a => a.AgendaId).Where(x => x != null).ToList();
        var agendas = await db.Agenda.AsNoTracking().Where(a => ids.Contains(a.Id)).ToDictionaryAsync(a => a.Id);
        var specialties = await db.SpecialtyNamesAsync();
        var professionals = await db.ProfessionalNamesAsync();
        var appointments = list.Select(a =>
        {
            var agenda = a.AgendaId is null ? null : agendas.GetValueOrDefault(a.AgendaId);
            var printable = !a.IsEncaixe || a.EncaixeAuth is "AUTORIZADO" or "NAO_EXIGIDA";
            return new { a.Id, date = a.Date.Ymd(), a.Time, a.Status, specialty = agenda is null ? "—" : specialties.Name(agenda.SpecialtyId), professional = agenda is null ? "—" : professionals.Name(agenda.ProfessionalId), voucher = on && a.Status != "CANCELADO" && printable };
        }).ToList();
        var waitlist = await db.WaitlistEntries.AsNoTracking().Where(w => w.PatientId == patientId).OrderByDescending(w => w.RequestedAt).ToListAsync();
        return new { appointments, waitlist = waitlist.Select(w => new { w.Id, w.Kind, w.Status, w.Situation, voucher = on }) };
    }

    private sealed class CalendarDay
    {
        public int Total { get; set; }
        public int Free { get; set; }
        [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)] public string? Blocked { get; set; }
        [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)] public string? Holiday { get; set; }
        public List<string> Professionals { get; } = [];
    }
}
