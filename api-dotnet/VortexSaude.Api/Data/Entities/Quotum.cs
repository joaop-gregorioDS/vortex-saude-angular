using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Quotum
{
    public string Id { get; set; } = null!;

    public string SpecialtyId { get; set; } = null!;

    public string OriginUnit { get; set; } = null!;

    public string Month { get; set; } = null!;

    public int LimitQty { get; set; }

    public double LimitValue { get; set; }

    public int UsedQty { get; set; }

    public string? ProfessionalId { get; set; }

    public int? WeeklyLimit { get; set; }

    public int ExtraQty { get; set; }

    public double ExtraValue { get; set; }

    public double UsedValue { get; set; }

    public string Status { get; set; } = null!;

    public string? Label { get; set; }
}
