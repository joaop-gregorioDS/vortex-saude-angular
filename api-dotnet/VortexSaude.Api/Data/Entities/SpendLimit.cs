using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SpendLimit
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public int Year { get; set; }

    public int Month { get; set; }

    public string GroupName { get; set; } = null!;

    public double ValueLimit { get; set; }

    public int QtyLimit { get; set; }

    public double ExtraValue { get; set; }

    public int ExtraQty { get; set; }

    public double UsedValue { get; set; }

    public int UsedQty { get; set; }

    public string Status { get; set; } = null!;
}
