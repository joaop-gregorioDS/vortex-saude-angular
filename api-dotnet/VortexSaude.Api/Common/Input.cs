using System.Text.Json;
using System.Text.RegularExpressions;

namespace VortexSaude.Api.Common;

/// <summary>Leitura do corpo JSON e da consulta com as mensagens da API anterior (zod 4): "campo: mensagem", 400.</summary>
public sealed class Input
{
    private readonly JsonElement _root;
    private readonly List<string> _issues = [];
    private Input(JsonElement root, string? issue) { _root = root; if (issue is not null) _issues.Add($"corpo: {issue}"); }

    private static string Wrong(string expected, string received) => $"Invalid input: expected {expected}, received {received}";

    /// <summary>Parâmetros da consulta; números chegam como texto e são convertidos por <see cref="Coerce"/>.</summary>
    public static Input Query(HttpContext http) => new(JsonSerializer.SerializeToElement(http.Request.Query.ToDictionary(q => q.Key, q => q.Value.ToString())), null);

    public static async Task<Input> ReadAsync(HttpContext http)
    {
        try
        {
            using var doc = await JsonDocument.ParseAsync(http.Request.Body);
            var root = doc.RootElement.Clone();
            return new Input(root, root.ValueKind == JsonValueKind.Object ? null : Wrong("object", Kind(root)));
        }
        catch (JsonException) { return new Input(default, Wrong("object", "undefined")); }
    }

    public IResult? Result => _issues.Count == 0 ? null : ApiError.Of(400, string.Join("; ", _issues));
    public void Fail(string field, string message) => _issues.Add($"{field}: {message}");

    private static string Kind(JsonElement e) => e.ValueKind switch
    {
        JsonValueKind.String => "string", JsonValueKind.Number => "number", JsonValueKind.True or JsonValueKind.False => "boolean",
        JsonValueKind.Null => "null", JsonValueKind.Undefined => "undefined", JsonValueKind.Array => "array", _ => "object",
    };

    private bool Get(string name, JsonValueKind[] kinds, string expected, bool required, bool nullable, out JsonElement value)
    {
        value = default;
        if (_root.ValueKind != JsonValueKind.Object) return false;
        if (!_root.TryGetProperty(name, out value)) { if (required) Fail(name, Wrong(expected, "undefined")); return false; }
        if (value.ValueKind == JsonValueKind.Null && nullable) return false;
        if (kinds.Contains(value.ValueKind)) return true;
        Fail(name, Wrong(expected, Kind(value)));
        return false;
    }

    public string? Str(string name, bool required = false, bool nullable = false, int min = 0, string? minMessage = null, bool trim = false, int max = int.MaxValue)
    {
        if (!Get(name, [JsonValueKind.String], "string", required, nullable, out var v)) return null;
        var s = v.GetString()!;
        if (trim) s = s.Trim();
        if (s.Length < min) Fail(name, minMessage ?? $"Too small: expected string to have >={min} characters");
        if (s.Length > max) Fail(name, $"Too big: expected string to have <={max} characters");
        return s;
    }

    public string? Matching(string name, string pattern, string? message = null, bool required = false)
    {
        var s = Str(name, required);
        if (s is not null && !Regex.IsMatch(s, pattern)) Fail(name, message ?? $"Invalid string: must match pattern /{pattern}/");
        return s;
    }

    public string? OneOf(string name, string[] options, bool required = false, string? message = null)
    {
        if (_root.ValueKind != JsonValueKind.Object) return null;
        var found = _root.TryGetProperty(name, out var v);
        if (!found && !required) return null;
        var s = found && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
        if (s is null || !options.Contains(s)) Fail(name, message ?? $"Invalid option: expected one of {string.Join("|", options.Select(o => $"\"{o}\""))}");
        return s;
    }

    /// <summary>Número vindo como texto (consulta); o vazio vale zero, como na conversão do JavaScript.</summary>
    public int? Coerce(string name, bool required = false, int? min = null, int? max = null)
    {
        if (_root.ValueKind != JsonValueKind.Object) return null;
        if (!_root.TryGetProperty(name, out var v)) { if (required) Fail(name, Wrong("number", "NaN")); return null; }
        var text = v.GetString()!.Trim();
        var d = 0d;
        if (text.Length > 0 && !double.TryParse(text, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out d)) { Fail(name, Wrong("number", "NaN")); return null; }
        return Range(name, d, min, max, null);
    }

    private int? Range(string name, double d, int? min, int? max, string? message)
    {
        if (d != Math.Floor(d)) { Fail(name, Wrong("int", "number")); return null; }
        if (min is not null && d < min) Fail(name, message ?? $"Too small: expected number to be >={min}");
        if (max is not null && d > max) Fail(name, message ?? $"Too big: expected number to be <={max}");
        return (int)Math.Clamp(d, int.MinValue, int.MaxValue);
    }

    public int? Int(string name, bool required = false, int? min = null, int? max = null, string? message = null) =>
        Get(name, [JsonValueKind.Number], "number", required, false, out var v) ? Range(name, v.GetDouble(), min, max, message) : null;

    public double? Num(string name, double? min = null)
    {
        if (!Get(name, [JsonValueKind.Number], "number", false, false, out var v)) return null;
        var d = v.GetDouble();
        if (min is not null && d < min) Fail(name, $"Too small: expected number to be >={min}");
        return d;
    }

    public bool? Bool(string name) => Get(name, [JsonValueKind.True, JsonValueKind.False], "boolean", false, false, out var v) ? v.GetBoolean() : null;

    public List<string>? Strings(string name, bool required = false, int min = 0)
    {
        if (!Get(name, [JsonValueKind.Array], "array", required, false, out var v)) return null;
        if (v.GetArrayLength() < min) Fail(name, $"Too small: expected array to have >={min} items");
        var list = new List<string>();
        var i = 0;
        foreach (var item in v.EnumerateArray())
        {
            if (item.ValueKind == JsonValueKind.String) list.Add(item.GetString()!);
            else Fail($"{name}.{i}", Wrong("string", Kind(item)));
            i++;
        }
        return list;
    }

    /// <summary>Lista de objetos; cada item vira um Input que acumula os erros com o caminho "nome.i.campo".</summary>
    public List<T>? Items<T>(string name, int min, Func<Input, T> read)
    {
        if (!Get(name, [JsonValueKind.Array], "array", true, false, out var v)) return null;
        if (v.GetArrayLength() < min) Fail(name, $"Too small: expected array to have >={min} items");
        var list = new List<T>();
        var i = 0;
        foreach (var item in v.EnumerateArray())
        {
            var child = new Input(item, null);
            if (item.ValueKind != JsonValueKind.Object) Fail($"{name}.{i}", Wrong("object", Kind(item)));
            else
            {
                list.Add(read(child));
                foreach (var issue in child._issues) _issues.Add($"{name}.{i}.{issue}");
            }
            i++;
        }
        return list;
    }

    /// <summary>Objeto aninhado (usado nos sinais vitais).</summary>
    public JsonElement? Object(string name) => Get(name, [JsonValueKind.Object], "object", true, false, out var v) ? v : null;
}
