using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Team
{
    public string Id { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Ine { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? UnitId { get; set; }

    public string? AreaId { get; set; }

    public bool Active { get; set; }

    public bool Imported { get; set; }
}
