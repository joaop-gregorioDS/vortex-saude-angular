using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Ppi
{
    public string Id { get; set; } = null!;

    public int Year { get; set; }

    public int Month { get; set; }

    public string DestCity { get; set; } = null!;

    public string? ProcedureCode { get; set; }

    public string? Agg { get; set; }

    public int Qty { get; set; }

    public double Value { get; set; }

    public int UsedQty { get; set; }

    public double UsedValue { get; set; }

    public string? UnitId { get; set; }

    public string? AggregateId { get; set; }

    public string Status { get; set; } = null!;

    public string? SpecialtyId { get; set; }

    public int ExtraQty { get; set; }

    public double ExtraValue { get; set; }
}
