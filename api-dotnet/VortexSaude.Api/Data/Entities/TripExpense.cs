using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TripExpense
{
    public string Id { get; set; } = null!;

    public string TripId { get; set; } = null!;

    public string TypeId { get; set; } = null!;

    public int Qty { get; set; }

    public double UnitValue { get; set; }

    public double Total { get; set; }

    public string Kind { get; set; } = null!;

    public DateTime At { get; set; }
}
