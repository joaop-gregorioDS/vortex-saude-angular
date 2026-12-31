using System.Text.Json;
using System.Text.Json.Serialization;
using VortexSaude.Api.Data;

namespace VortexSaude.Api.Common;

/// <summary>Datas são gravadas em UTC sem fuso (como na API anterior) e saem no formato ISO com milissegundos.</summary>
public sealed class UtcDateConverter : JsonConverter<DateTime>
{
    public override DateTime Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options) => reader.GetDateTime();
    public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options) =>
        writer.WriteStringValue(value.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'"));
}

public static class Rows
{
    /// <summary>Somente os campos gravados da entidade (sem navegações), com nomes em camelCase.</summary>
    public static Dictionary<string, object?> Scalars(this SaudeDb db, object entity) =>
        db.Entry(entity).Properties.ToDictionary(p => JsonNamingPolicy.CamelCase.ConvertName(p.Metadata.Name), p => p.CurrentValue);
}
