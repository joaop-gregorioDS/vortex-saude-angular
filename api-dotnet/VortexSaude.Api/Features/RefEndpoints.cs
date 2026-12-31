using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;

namespace VortexSaude.Api.Features;

public static class RefEndpoints
{
    public static void MapRef(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/ref", async (SaudeDb db) => Results.Ok(new
        {
            units = await db.Units.OrderBy(x => x.Name).Select(x => new { x.Id, x.Name, x.Type }).ToListAsync(),
            specialties = await db.Specialties.OrderBy(x => x.Name).Select(x => new { x.Id, x.Name }).ToListAsync(),
            professionals = await db.Professionals.Where(x => x.Active).OrderBy(x => x.Name).Select(x => new { x.Id, x.Name, x.SpecialtyId, x.UnitId }).ToListAsync(),
            procedures = await db.Procedures.OrderBy(x => x.Name).Select(x => new { x.Code, x.Name, x.Kind, x.Value }).ToListAsync(),
        })).RequireSession();

        app.MapGet("/api/patients", async (string? q, SaudeDb db) =>
        {
            var term = (q ?? "").Trim();
            if (term.Length < 2) return Results.Ok(Array.Empty<object>());
            var digits = Format.OnlyDigits(term);
            var byDocument = digits.Length >= 3;
            return Results.Ok(await db.Patients
                .Where(p => p.Active && (EF.Functions.ILike(p.Name, $"%{term}%") || (byDocument && (p.Cpf!.Contains(digits) || p.Cns!.Contains(digits)))))
                .OrderBy(p => p.Name).Take(15)
                .Select(p => new { p.Id, p.Name, p.BirthDate, p.Sex, p.Cpf, p.Cns }).ToListAsync());
        }).RequireSession();
    }
}
