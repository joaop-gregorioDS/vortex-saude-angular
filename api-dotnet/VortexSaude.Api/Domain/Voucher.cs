using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Data;
using static VortexSaude.Api.Domain.Rules;

namespace VortexSaude.Api.Domain;

/// <summary>Comprovante do agendamento: senha única, código de barras Code 39 e orientações.</summary>
public static class Voucher
{
    private const string Alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private static readonly Dictionary<char, string> Code39 = new()
    {
        ['0'] = "nnnwwnwnn", ['1'] = "wnnwnnnnw", ['2'] = "nnwwnnnnw", ['3'] = "wnwwnnnnn", ['4'] = "nnnwwnnnw", ['5'] = "wnnwwnnnn", ['6'] = "nnwwwnnnn", ['7'] = "nnnwnnwnw",
        ['8'] = "wnnwnnwnn", ['9'] = "nnwwnnwnn", ['A'] = "wnnnnwnnw", ['B'] = "nnwnnwnnw", ['C'] = "wnwnnwnnn", ['D'] = "nnnnwwnnw", ['E'] = "wnnnwwnnn", ['F'] = "nnwnwwnnn",
        ['G'] = "nnnnnwwnw", ['H'] = "wnnnnwwnn", ['I'] = "nnwnnwwnn", ['J'] = "nnnnwwwnn", ['K'] = "wnnnnnnww", ['L'] = "nnwnnnnww", ['M'] = "wnwnnnnwn", ['N'] = "nnnnwnnww",
        ['O'] = "wnnnwnnwn", ['P'] = "nnwnwnnwn", ['Q'] = "nnnnnnwww", ['R'] = "wnnnnnwwn", ['S'] = "nnwnnnwwn", ['T'] = "nnnnwnwwn", ['U'] = "wwnnnnnnw", ['V'] = "nwwnnnnnw",
        ['W'] = "wwwnnnnnn", ['X'] = "nwnnwnnnw", ['Y'] = "wwnnwnnnn", ['Z'] = "nwwnwnnnn", ['-'] = "nwnnnnwnw", ['.'] = "wwnnnnwnn", [' '] = "nwwnnnwnn", ['*'] = "nwnnwnwnn",
    };

    private static string? Svg(string text, int height = 46)
    {
        var t = text.ToUpperInvariant();
        if (t.Length == 0 || t.Any(c => c == '*' || !Code39.ContainsKey(c))) return null;
        var rects = new StringBuilder();
        var x = 0;
        var first = true;
        foreach (var c in $"*{t}*")
        {
            if (!first) x += 1;
            first = false;
            var pattern = Code39[c];
            for (var i = 0; i < pattern.Length; i++)
            {
                var w = pattern[i] == 'w' ? 3 : 1;
                if (i % 2 == 0) rects.Append($"<rect x=\"{x}\" y=\"0\" width=\"{w}\" height=\"{height}\" fill=\"#000\"/>");
                x += w;
            }
        }
        return $"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {x} {height}\" preserveAspectRatio=\"none\" role=\"img\" aria-label=\"Código de barras {t}\">{rects}</svg>";
    }

    private static async Task<string?> CodeForAsync(SaudeDb db, string appointmentId)
    {
        var ap = await db.Appointments.FirstAsync(x => x.Id == appointmentId);
        if (!string.IsNullOrEmpty(ap.VoucherCode)) return ap.VoucherCode;
        for (var k = 0; k < 10; k++)
        {
            var code = RandomNumberGenerator.GetString(Alphabet, 10);
            if (await db.Appointments.AnyAsync(x => x.VoucherCode == code)) continue;
            ap.VoucherCode = code;
            await db.SaveChangesAsync();
            return code;
        }
        return null;
    }

    private static async Task<List<object>> OrientationsAsync(SaudeDb db, Data.Entities.Appointment ap, string? professionalId)
    {
        var pr = ap.ProcedureCode is null ? null : await db.Procedures.AsNoTracking().FirstOrDefaultAsync(p => p.Code == ap.ProcedureCode);
        var exam = pr is not null && (pr.Kind == "EXAME" || pr.Kind == "PROCEDIMENTO");
        var sp = ap.SpecialtyId is null ? null : await db.Specialties.AsNoTracking().FirstOrDefaultAsync(s => s.Id == ap.SpecialtyId);
        var kind = exam ? pr!.Kind : "CONSULTA";
        var recommendations = await db.ScheduleRecommendations.AsNoTracking().Where(r => r.Kind == kind && r.Active).OrderBy(r => r.Id).ToListAsync();
        bool Match(string? rule, string? value) => string.IsNullOrEmpty(rule) || rule == value;
        var result = recommendations
            .Where(r => Match(r.UnitId, ap.UnitId) && Match(r.ProfessionalId, professionalId) && Match(r.SpecialtyId, ap.SpecialtyId) && Match(r.ProcedureCode, ap.ProcedureCode))
            .Select(r => (object)new { source = "Recomendação", text = string.IsNullOrEmpty(r.Complement) ? r.Text : $"{r.Text} — {r.Complement}" }).ToList();
        if (!string.IsNullOrEmpty(pr?.Guidance)) result.Add(new { source = "Procedimento", text = pr.Guidance });
        if (!string.IsNullOrEmpty(sp?.Guidance) && !exam) result.Add(new { source = "Consulta", text = sp.Guidance });
        return result;
    }

    public static async Task<object?> DataAsync(SaudeDb db, string appointmentId)
    {
        var ap = await db.Appointments.FirstOrDefaultAsync(x => x.Id == appointmentId);
        if (ap is null) return null;
        var patient = await db.Patients.AsNoTracking().FirstAsync(p => p.Id == ap.PatientId);
        var agenda = ap.AgendaId is null ? null : await db.Agenda.AsNoTracking().Include(a => a.Professional).Include(a => a.Specialty).FirstOrDefaultAsync(a => a.Id == ap.AgendaId);
        var code = await CodeForAsync(db, ap.Id);
        var unit = ap.UnitId is null ? null : await db.Units.Where(u => u.Id == ap.UnitId).Select(u => u.Name).FirstOrDefaultAsync();
        var group = ap.UserGroupId is null ? null : await db.UserGroups.Where(g => g.Id == ap.UserGroupId).Select(g => g.Name).FirstOrDefaultAsync();
        return new
        {
            appointmentId = ap.Id, protocol = ap.Notes ?? ap.Id[..Math.Min(10, ap.Id.Length)], code, svg = code is null ? null : Svg(code), patient = patient.Name, patient.Cns,
            date = ap.Date.Ymd(), ap.Time, specialty = agenda?.Specialty.Name, professional = agenda?.Professional.Name, unit, room = agenda?.Room, obs = agenda?.Obs,
            orientations = await OrientationsAsync(db, ap, agenda?.ProfessionalId), group, ap.Auto, ap.AgreementValue,
        };
    }
}
