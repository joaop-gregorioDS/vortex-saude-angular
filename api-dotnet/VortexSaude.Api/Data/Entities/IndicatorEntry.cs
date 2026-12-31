using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class IndicatorEntry
{
    public string Id { get; set; } = null!;

    public string IndicatorId { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public string Period { get; set; } = null!;

    public double Value { get; set; }

    public string? By { get; set; }

    public DateTime At { get; set; }

    public virtual ProfIndicator Indicator { get; set; } = null!;
}
