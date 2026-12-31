using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Procedure
{
    public string Code { get; set; } = null!;

    public string Name { get; set; } = null!;

    public double Value { get; set; }

    public string Kind { get; set; } = null!;

    public int? MinAge { get; set; }

    public int? MaxAge { get; set; }

    public string? Sex { get; set; }

    public int CarenceDays { get; set; }

    public int? MinAgeMonths { get; set; }

    public int? MaxAgeMonths { get; set; }

    public string? Complexity { get; set; }

    public int? QtyMax { get; set; }

    public string? Competence { get; set; }

    public string? Guidance { get; set; }
}
