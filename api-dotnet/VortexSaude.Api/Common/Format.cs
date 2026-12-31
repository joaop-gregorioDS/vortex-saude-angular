using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace VortexSaude.Api.Common;

public static partial class Format
{
    [GeneratedRegex(@"\D")] private static partial Regex NonDigit();
    public static string OnlyDigits(string? s) => NonDigit().Replace(s ?? "", "");
    public static string? Digits(string? s) => Blank(OnlyDigits(s));
    public static string? Blank(string? s) => string.IsNullOrEmpty(s) ? null : s;

    /// <summary>Agora, sem marcação de fuso, como o banco grava (UTC).</summary>
    public static DateTime Now => DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
    public static DateTime? Noon(string? day) =>
        DateTime.TryParseExact(day, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d) ? d.AddHours(12) : null;

    public static int AgeOf(DateTime birth)
    {
        var now = DateTime.UtcNow;
        var age = now.Year - birth.Year;
        if (now.Month < birth.Month || (now.Month == birth.Month && now.Day < birth.Day)) age--;
        return age;
    }

    public static bool ValidCpf(string raw)
    {
        var c = OnlyDigits(raw);
        if (c.Length != 11 || c.Distinct().Count() == 1) return false;
        int Calc(int n)
        {
            var s = 0;
            for (var i = 0; i < n; i++) s += (c[i] - '0') * (n + 1 - i);
            var r = s * 10 % 11;
            return r == 10 ? 0 : r;
        }
        return Calc(9) == c[9] - '0' && Calc(10) == c[10] - '0';
    }

    public static bool ValidCns(string c)
    {
        if (c.Length != 15 || !c.All(char.IsAsciiDigit)) return false;
        if (c[0] is '1' or '2')
        {
            var pis = c[..11];
            var sum = 0;
            for (var i = 0; i < 11; i++) sum += (pis[i] - '0') * (15 - i);
            var dv = sum % 11 == 0 ? 0 : 11 - sum % 11;
            if (dv != 10) return $"{pis}000{dv}" == c;
            sum += 2;
            return $"{pis}001{11 - sum % 11}" == c;
        }
        if (c[0] is not ('7' or '8' or '9')) return false;
        return Enumerable.Range(0, 15).Sum(i => (c[i] - '0') * (15 - i)) % 11 == 0;
    }

    /// <summary>Chave fonética simplificada para português (cadastros duplicados).</summary>
    public static string PhoneticKey(string name) => string.Join(' ', Regex.Split(name, @"\s+")
        .Where(p => p.Length > 0 && p.ToUpperInvariant() is not ("DA" or "DE" or "DO" or "DAS" or "DOS" or "E"))
        .Select(PhoneticWord));

    private static string PhoneticWord(string word)
    {
        var plain = new string([.. word.Normalize(NormalizationForm.FormD).Where(ch => CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)]);
        var s = Regex.Replace(plain.ToUpperInvariant(), "[^A-Z]", "");
        if (s.Length == 0) return "";
        foreach (var (pattern, to) in new (string, string)[] { ("PH", "F"), ("CH|SH", "X"), ("LH", "L"), ("NH", "N"), ("QU", "K"), ("GU(?=[EI])", "G"), ("C(?=[EI])", "S"), ("C", "K"), ("Q", "K"), ("W", "V"), ("Y", "I"), ("Z", "S"), ("SS", "S"), ("H", ""), (@"(.)\1+", "$1") })
            s = Regex.Replace(s, pattern, to);
        return s.Length == 0 ? "" : s[0] + Regex.Replace(s[1..], "[AEIOU]", "");
    }
}
