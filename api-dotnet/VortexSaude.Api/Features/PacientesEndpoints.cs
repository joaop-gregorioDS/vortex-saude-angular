using System.Net.Mail;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;

namespace VortexSaude.Api.Features;

/// <summary>Cadastro de pacientes: busca, ficha com histórico, validação de CPF/CNS e consistência de duplicidades.</summary>
public static class PacientesEndpoints
{
    public sealed record PatientBody(string? Name, string? BirthDate, string? Sex, string? MotherName, string? Cpf, string? Cns, string? Rg, string? SocialName,
        string? Phone, string? Email, string? Cep, string? Street, string? Number, string? District, string? City, string? Uf, bool? ConfirmDuplicate);
    public sealed record ContactBody(string? Phone, string? Email, string? Cep, string? Street, string? Number, string? District, string? City, string? Uf, string? SocialName, string? Observations);
    public sealed record InactivateBody(string? Reason);

    private sealed record Hard(string Id, string Name, string Field);
    private sealed record Soft(string Id, string Name, DateTime BirthDate, string MotherName, string? Cpf, string? Cns);
    private sealed record Duplicates(List<Hard> Hard, List<Soft> Soft);

    private static bool EmailOk(string? email) => string.IsNullOrEmpty(email) || (MailAddress.TryCreate(email, out var a) && a.Address == email && email.Split('@')[^1].Contains('.'));

    private static Validation Identity(PatientBody b)
    {
        var name = (b.Name ?? "").Trim();
        return new Validation()
            .Check(name.Length >= 3, "name", "Informe o nome completo.")
            .Check(name.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length >= 2, "name", "Informe o nome completo (nome e sobrenome).")
            .Check(Format.Noon(b.BirthDate) is not null, "birthDate", "Data de nascimento inválida.")
            .Check((b.MotherName ?? "").Trim().Length >= 3, "motherName", "Informe o nome da mãe.");
    }

    private static async Task<Duplicates> FindDuplicates(SaudeDb db, string name, DateTime birth, string motherName, string? cpf, string? rg, string? cns)
    {
        var active = db.Patients.AsNoTracking().Where(p => p.Active);
        var hard = new List<Hard>();
        if (!string.IsNullOrWhiteSpace(cpf) && await active.FirstOrDefaultAsync(p => p.Cpf == cpf) is { } byCpf) hard.Add(new(byCpf.Id, byCpf.Name, "CPF"));
        if (!string.IsNullOrWhiteSpace(rg) && await active.FirstOrDefaultAsync(p => p.Rg == rg) is { } byRg) hard.Add(new(byRg.Id, byRg.Name, "RG"));
        if (!string.IsNullOrWhiteSpace(cns) && await active.FirstOrDefaultAsync(p => p.Cns == cns) is { } byCns) hard.Add(new(byCns.Id, byCns.Name, "CNS"));
        var key = Format.PhoneticKey(name);
        var motherKey = Format.PhoneticKey(motherName);
        var soft = (await active.Where(p => p.NameKey == key).ToListAsync())
            .Where(x => x.BirthDate.Date == birth.Date || Format.PhoneticKey(x.MotherName) == motherKey)
            .Select(x => new Soft(x.Id, x.Name, x.BirthDate, x.MotherName, x.Cpf, x.Cns)).ToList();
        return new(hard, soft);
    }

    public static void MapPacientes(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/pacientes").RequireSession("pacientes");

        group.MapGet("/", async (string? q, int? page, int? size, SaudeDb db) =>
        {
            var (p, s) = (page ?? 1, size ?? 15);
            var invalid = new Validation().Check(p >= 1, "page", "Mínimo 1.").Check(s is >= 5 and <= 50, "size", "Entre 5 e 50.").Result;
            if (invalid is not null) return invalid;
            var term = (q ?? "").Trim();
            var digits = Format.OnlyDigits(term);
            var byDocument = digits.Length >= 3;
            var query = db.Patients.Where(x => x.Active);
            if (term.Length > 0)
                query = query.Where(x => EF.Functions.ILike(x.Name, $"%{term}%") || EF.Functions.ILike(x.SocialName!, $"%{term}%") || (byDocument && (x.Cpf!.Contains(digits) || x.Cns!.Contains(digits))));
            var total = await query.CountAsync();
            var rows = await query.OrderBy(x => x.Name).Skip((p - 1) * s).Take(s)
                .Select(x => new { x.Id, x.Name, x.SocialName, x.BirthDate, x.Sex, x.Cpf, x.Cns, x.Phone, x.City }).ToListAsync();
            return Results.Ok(new { total, page = p, size = s, rows = rows.Select(x => new { x.Id, x.Name, x.SocialName, x.BirthDate, x.Sex, x.Cpf, x.Cns, x.Phone, x.City, age = Format.AgeOf(x.BirthDate) }) });
        });

        group.MapGet("/duplicados", async (SaudeDb db) =>
        {
            var all = await db.Patients.AsNoTracking().Where(p => p.Active).OrderByDescending(p => p.UpdatedAt).ToListAsync();
            return Results.Ok(all.GroupBy(p => $"{p.NameKey}|{p.BirthDate:yyyy-MM-dd}|{Format.PhoneticKey(p.MotherName)}")
                .Where(g => g.Count() > 1)
                .Select(g => g.Select(p => new { p.Id, p.Name, p.BirthDate, p.MotherName, p.Cpf, p.Cns })));
        }).RequireRoles(Roles.Managers);

        group.MapGet("/{id}", async (string id, SaudeDb db) =>
        {
            var patient = await db.Patients.FirstOrDefaultAsync(p => p.Id == id);
            if (patient is null) return ApiError.NotFound("Paciente não encontrado.");
            var notes = await db.PatientNotes.AsNoTracking().Where(n => n.PatientId == id).OrderByDescending(n => n.At).Take(10).ToListAsync();
            var appointments = await db.Appointments.Where(a => a.PatientId == id).OrderByDescending(a => a.Date).Take(15)
                .Select(a => new { a.Id, a.Date, a.Time, a.Status, specialty = a.Agenda == null ? "—" : a.Agenda.Specialty.Name, professional = a.Agenda == null ? "—" : a.Agenda.Professional.Name }).ToListAsync();
            var waitlist = await db.WaitlistEntries.AsNoTracking().Where(w => w.PatientId == id).OrderByDescending(w => w.RequestedAt).Take(10).ToListAsync();
            var specialties = await db.Specialties.ToDictionaryAsync(x => x.Id, x => x.Name);
            var procedures = await db.Procedures.ToDictionaryAsync(x => x.Code, x => x.Name);
            var result = db.Scalars(patient);
            result.Remove("photo");
            result["notes"] = notes.Select(n => db.Scalars(n));
            result["age"] = Format.AgeOf(patient.BirthDate);
            result["appointments"] = appointments;
            result["waitlist"] = waitlist.Select(w => new
            {
                w.Id, w.Kind,
                destination = (w.SpecialtyId is not null ? specialties.GetValueOrDefault(w.SpecialtyId) : null) ?? (w.ProcedureCode is not null ? procedures.GetValueOrDefault(w.ProcedureCode) : null) ?? "—",
                w.Status, w.Situation, w.Priority, w.RequestedAt,
            });
            return Results.Ok(result);
        });

        group.MapPost("/verificar", async (PatientBody b, SaudeDb db) =>
        {
            if (Identity(b).Result is { } invalid) return invalid;
            var found = await FindDuplicates(db, b.Name!.Trim(), Format.Noon(b.BirthDate)!.Value, b.MotherName!.Trim(), Format.Digits(b.Cpf), b.Rg, Format.Digits(b.Cns));
            return Results.Ok(found);
        });

        group.MapPost("/", async (PatientBody b, SaudeDb db, HttpContext http) =>
        {
            var invalid = Identity(b).Check(b.Sex is "M" or "F", "sex", "Informe o sexo (M ou F).").Check(EmailOk(b.Email), "email", "E-mail inválido.")
                .Check((b.Uf?.Length ?? 0) <= 2, "uf", "Máximo de 2 caracteres.").Result;
            if (invalid is not null) return invalid;
            var cpf = Format.OnlyDigits(b.Cpf);
            var cns = Format.OnlyDigits(b.Cns);
            var birth = Format.Noon(b.BirthDate)!.Value;
            if (birth > Format.Now) return ApiError.Invalid("Data de nascimento inválida.");
            if (cpf.Length > 0 && !Format.ValidCpf(cpf)) return ApiError.Invalid("CPF inválido.");
            if (cns.Length > 0 && !Format.ValidCns(cns)) return ApiError.Invalid("CNS inválido.");
            if (cpf.Length == 0 && cns.Length == 0) return ApiError.Invalid("Informe o CPF ou o CNS do paciente.");

            var name = b.Name!.Trim();
            var mother = b.MotherName!.Trim();
            var dup = await FindDuplicates(db, name, birth, mother, Format.Blank(cpf), b.Rg, Format.Blank(cns));
            if (dup.Hard.Count > 0)
                return Results.Json(new { error = $"Documento já cadastrado para {string.Join(", ", dup.Hard.Select(h => $"{h.Name} ({h.Field})"))}.", duplicates = dup }, statusCode: 409);
            if (dup.Soft.Count > 0 && b.ConfirmDuplicate != true)
                return Results.Json(new { error = "Há cadastros parecidos (mesmo nome fonético e nascimento/mãe). Confirme se é outra pessoa.", duplicates = dup, needsConfirmation = true }, statusCode: 409);

            var patient = new Patient
            {
                Id = SaudeDb.NewId(), Name = name, NameKey = Format.PhoneticKey(name), SocialName = Format.Blank(b.SocialName), UseSocial = !string.IsNullOrEmpty(b.SocialName),
                BirthDate = birth, Sex = b.Sex!, MotherName = mother, Cpf = Format.Blank(cpf), Cns = Format.Blank(cns), Rg = Format.Blank(b.Rg), Phone = Format.Digits(b.Phone),
                Email = Format.Blank(b.Email), Cep = Format.Digits(b.Cep), Street = Format.Blank(b.Street), Number = Format.Blank(b.Number), District = Format.Blank(b.District),
                City = Format.Blank(b.City), Uf = Format.Blank(b.Uf?.ToUpperInvariant()), Active = true, CreatedAt = Format.Now,
            };
            db.Add(patient);
            await db.SaveChangesAsync();
            var user = http.CurrentUser();
            var mirror = db.Scalars(patient);
            mirror.Remove("photo");
            await db.WriteAsync(user.Id, user.Name, "Patient", patient.Id, "INSERT", after: mirror);
            return Results.Json(new { patient.Id }, statusCode: 201);
        });

        group.MapPut("/{id}", async (string id, ContactBody b, SaudeDb db, HttpContext http) =>
        {
            var invalid = new Validation().Check(EmailOk(b.Email), "email", "E-mail inválido.").Check((b.Uf?.Length ?? 0) <= 2, "uf", "Máximo de 2 caracteres.").Result;
            if (invalid is not null) return invalid;
            var p = await db.Patients.FirstOrDefaultAsync(x => x.Id == id);
            if (p is null) return ApiError.NotFound("Paciente não encontrado.");
            var before = db.Scalars(p);
            before.Remove("photo");
            p.Phone = Format.Digits(b.Phone); p.Email = Format.Blank(b.Email); p.Cep = Format.Digits(b.Cep); p.Street = Format.Blank(b.Street);
            p.Number = Format.Blank(b.Number); p.District = Format.Blank(b.District); p.City = Format.Blank(b.City); p.Uf = Format.Blank(b.Uf?.ToUpperInvariant());
            p.SocialName = Format.Blank(b.SocialName); p.UseSocial = !string.IsNullOrEmpty(b.SocialName); p.Observations = Format.Blank(b.Observations);
            await db.SaveChangesAsync();
            var user = http.CurrentUser();
            await db.WriteAsync(user.Id, user.Name, "Patient", id, "UPDATE", before, new { p.Phone, p.Email, p.Cep, p.Street, p.Number, p.District, p.City, p.Uf, p.SocialName, p.UseSocial, p.Observations });
            return Results.Ok(new { ok = true });
        });

        group.MapPost("/{id}/inativar", async (string id, InactivateBody b, SaudeDb db, HttpContext http) =>
        {
            var reason = (b.Reason ?? "").Trim();
            if (new Validation().Check(reason.Length >= 3, "reason", "Informe o motivo da inativação.").Result is { } invalid) return invalid;
            var p = await db.Patients.FirstOrDefaultAsync(x => x.Id == id);
            if (p is null || !p.Active) return ApiError.NotFound("Paciente não encontrado ou já inativo.");
            var now = Format.Now;
            var open = await db.Appointments.CountAsync(a => a.PatientId == id && (a.Status == "AGENDADO" || a.Status == "CONFIRMADO") && a.Date >= now);
            if (open > 0) return ApiError.Invalid($"O paciente tem {open} agendamento(s) futuro(s): cancele-os antes de inativar.");
            p.Active = false; p.InactiveAt = now; p.InactiveReason = reason;
            await db.SaveChangesAsync();
            var user = http.CurrentUser();
            await db.WriteAsync(user.Id, user.Name, "Patient", id, "UPDATE", new { active = true }, new { active = false, motivo = reason });
            return Results.Ok(new { ok = true });
        }).RequireRoles(Roles.Managers);
    }
}
