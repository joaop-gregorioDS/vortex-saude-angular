using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Area
{
    public string Id { get; set; } = null!;

    public string? Polygon { get; set; }

    public string? UnitId { get; set; }

    public string Code { get; set; } = null!;

    public string Name { get; set; } = null!;

    public bool Active { get; set; }

    public DateTime? InactiveAt { get; set; }
}
