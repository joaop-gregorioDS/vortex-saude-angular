using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Requirement
{
    public int Id { get; set; }

    public string Module { get; set; } = null!;

    public string Text { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? Route { get; set; }

    public bool Risk { get; set; }

    public string? Note { get; set; }
}
