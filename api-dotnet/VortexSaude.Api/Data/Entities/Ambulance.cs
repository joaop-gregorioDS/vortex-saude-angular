using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Ambulance
{
    public string Id { get; set; } = null!;

    public string Prefix { get; set; } = null!;

    public string? Plate { get; set; }

    public string Type { get; set; } = null!;

    public string? UnitId { get; set; }

    public string? Team { get; set; }

    public string Status { get; set; } = null!;
}
