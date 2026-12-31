using System.Globalization;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;

namespace VortexSaude.Api.Domain;

/// <summary>Regras simples compartilhadas: parâmetros, horários da grade, feriados, bloqueios e cotas.</summary>
public static class Rules
{
    public static readonly string[] Active = ["AGENDADO", "CONFIRMADO", "ATENDIDO"];
    public static readonly CultureInfo PtBr = CultureInfo.GetCultureInfo("pt-BR");

    public static string[] Csv(string? v) => string.IsNullOrEmpty(v) ? [] : v.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
    public static string Ymd(this DateTime d) => d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
    public static string Month(this DateTime d) => d.ToString("yyyy-MM", CultureInfo.InvariantCulture);
    public static double JsRound(double v) => Math.Floor(v + 0.5);
    public static double Round2(double v) => JsRound(v * 100) / 100;

    /// <summary>"AAAA-MM-DD" ao meio-dia; formato inválido é erro, como na API anterior.</summary>
    public static DateTime Day(string v) => Format.Noon(v) ?? throw new FormatException($"Data inválida: {v}");

    public static async Task<string> SettingAsync(this SaudeDb db, string key, string def = "") =>
        await db.Settings.AsNoTracking().Where(s => s.Key == key).Select(s => s.Value).FirstOrDefaultAsync() ?? def;

    public static async Task<double> SettingNumAsync(this SaudeDb db, string key, double def)
    {
        var v = (await db.SettingAsync(key, def.ToString(CultureInfo.InvariantCulture))).Trim();
        if (v.Length == 0) return 0;
        return double.TryParse(v, NumberStyles.Float, CultureInfo.InvariantCulture, out var n) && double.IsFinite(n) ? n : def;
    }

    public static List<string> SlotTimes(string start, int n, int step)
    {
        var parts = start.Split(':');
        var first = int.Parse(parts[0]) * 60 + int.Parse(parts[1]);
        return [.. Enumerable.Range(0, Math.Max(0, n)).Select(i => first + i * step).Select(t => $"{t / 60:00}:{t % 60:00}")];
    }

    /// <summary>Horários ocupados, inclusive por agendamentos que tomam mais de uma vaga consecutiva.</summary>
    public static HashSet<string> Covered(List<string> times, IEnumerable<Appointment> appointments)
    {
        var covered = new HashSet<string>();
        foreach (var a in appointments)
        {
            var i = times.IndexOf(a.Time);
            if (i < 0) { covered.Add(a.Time); continue; }
            for (var k = 0; k < Math.Max(1, a.Span) && i + k < times.Count; k++) covered.Add(times[i + k]);
        }
        return covered;
    }

    public static async Task<Holiday?> HolidayForAsync(this SaudeDb db, DateTime date, string unitId, string scope = "AGENDAMENTO", bool ignore = false)
    {
        if (ignore) return null;
        var found = await db.Holidays.AsNoTracking().Where(h => h.Month == date.Month && h.Day == date.Day).ToListAsync();
        return found.FirstOrDefault(h => (h.Scope == "AMBOS" || h.Scope == scope) && !Csv(h.ExceptUnits).Contains(unitId));
    }

    public static async Task<AgendaBlock?> BlockForAsync(this SaudeDb db, Agendum a, string? time = null)
    {
        var day = a.Date.Date;
        var next = day.AddDays(1);
        var blocks = await db.AgendaBlocks.AsNoTracking()
            .Where(b => b.DateFrom <= next && b.DateTo >= day && (b.AgendaId == a.Id || b.ProfessionalId == a.ProfessionalId || (b.UnitId == a.UnitId && b.AgendaId == null && b.ProfessionalId == null)))
            .ToListAsync();
        return blocks.FirstOrDefault(b => string.IsNullOrEmpty(b.TimeFrom) || string.IsNullOrEmpty(b.TimeTo) || string.IsNullOrEmpty(time)
            || (string.CompareOrdinal(time, b.TimeFrom) >= 0 && string.CompareOrdinal(time, b.TimeTo) <= 0));
    }

    public static async Task<bool> UnitAllowsProcedureAsync(this SaudeDb db, string unitId, string code)
    {
        var codes = await db.UnitProcedures.Where(u => u.UnitId == unitId).Select(u => u.ProcedureCode).ToListAsync();
        return codes.Count == 0 || codes.Contains(code);
    }

    public static Task<Dictionary<string, string>> UnitNamesAsync(this SaudeDb db) => db.Units.AsNoTracking().ToDictionaryAsync(u => u.Id, u => u.Name);
    public static Task<Dictionary<string, string>> SpecialtyNamesAsync(this SaudeDb db) => db.Specialties.AsNoTracking().ToDictionaryAsync(u => u.Id, u => u.Name);
    public static Task<Dictionary<string, string>> ProcedureNamesAsync(this SaudeDb db) => db.Procedures.AsNoTracking().ToDictionaryAsync(u => u.Code, u => u.Name);
    public static Task<Dictionary<string, string>> ProfessionalNamesAsync(this SaudeDb db) => db.Professionals.AsNoTracking().ToDictionaryAsync(u => u.Id, u => u.Name);
    public static Task<Dictionary<string, string>> PatientNamesAsync(this SaudeDb db, IEnumerable<string> ids)
    {
        var list = ids.Distinct().ToList();
        return db.Patients.AsNoTracking().Where(p => list.Contains(p.Id)).ToDictionaryAsync(p => p.Id, p => p.Name);
    }
    public static string Name(this Dictionary<string, string> map, string? id, string fallback = "—") => id is not null && map.TryGetValue(id, out var v) ? v : fallback;
}
