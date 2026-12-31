using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Common;

namespace VortexSaude.Api.Data;

/// <summary>Preenche o que o ORM anterior preenchia no cliente: a data de atualização (o identificador vem de NewId).</summary>
public partial class SaudeDb
{
    public static string NewId() => "c" + RandomNumberGenerator.GetString("0123456789abcdefghijklmnopqrstuvwxyz", 24);

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries().Where(e => e.State is EntityState.Added or EntityState.Modified))
        {
            if (entry.Metadata.FindProperty("UpdatedAt") is null) continue;
            var updated = entry.Property("UpdatedAt");
            // um valor informado explicitamente é respeitado
            var informed = entry.State == EntityState.Added ? (DateTime)updated.CurrentValue! != default : updated.IsModified;
            if (!informed) updated.CurrentValue = Format.Now;
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}
