using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FpoPlan
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public int Year { get; set; }

    public string Code { get; set; } = null!;

    public int Qty { get; set; }

    public double Value { get; set; }

    public string Complexity { get; set; } = null!;
}
