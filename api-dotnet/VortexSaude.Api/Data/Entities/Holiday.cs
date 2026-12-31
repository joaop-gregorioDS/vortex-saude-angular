using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Holiday
{
    public string Id { get; set; } = null!;

    public int Month { get; set; }

    public int Day { get; set; }

    public string Description { get; set; } = null!;

    public string Scope { get; set; } = null!;

    public string? ExceptUnits { get; set; }
}
