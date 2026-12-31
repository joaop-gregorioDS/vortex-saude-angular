using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AuditLog
{
    public string Id { get; set; } = null!;

    public string? UserId { get; set; }

    public string? UserName { get; set; }

    public string Entity { get; set; } = null!;

    public string? EntityId { get; set; }

    public string Action { get; set; } = null!;

    public string? Before { get; set; }

    public string? After { get; set; }

    public DateTime At { get; set; }
}
