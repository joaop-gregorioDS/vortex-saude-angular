using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class RouteQuotum
{
    public string Id { get; set; } = null!;

    public string RouteId { get; set; } = null!;

    public string Period { get; set; } = null!;

    public int? QtyLimit { get; set; }

    public double? ValueLimit { get; set; }

    public int UsedQty { get; set; }

    public double UsedValue { get; set; }
}
