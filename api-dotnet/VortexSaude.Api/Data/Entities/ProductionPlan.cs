using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProductionPlan
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string Month { get; set; } = null!;

    public string Code { get; set; } = null!;

    public int Qty { get; set; }
}
