using System.Text.Json;
using VortexSaude.Api.Data;
using VortexSaude.Api.Data.Entities;

namespace VortexSaude.Api.Common;

public static class Audit
{
    private static readonly JsonSerializerOptions Options = new() { Converters = { new UtcDateConverter() } };

    /// <summary>Trilha de auditoria: operador, operação e espelho antes/depois.</summary>
    public static async Task WriteAsync(this SaudeDb db, string? userId, string? userName, string entity, string? entityId, string action, object? before = null, object? after = null)
    {
        db.Add(new AuditLog
        {
            Id = SaudeDb.NewId(), UserId = userId, UserName = userName, Entity = entity, EntityId = entityId, Action = action, At = Format.Now,
            Before = before is null ? null : JsonSerializer.Serialize(before, Options),
            After = after is null ? null : JsonSerializer.Serialize(after, Options),
        });
        await db.SaveChangesAsync();
    }
}
