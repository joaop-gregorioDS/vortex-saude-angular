using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class StockCompetence
{
    public string Id { get; set; } = null!;

    public string Month { get; set; } = null!;

    public string Status { get; set; } = null!;

    public DateTime? ClosedAt { get; set; }

    public string? ClosedBy { get; set; }

    public string? Snapshot { get; set; }
}
