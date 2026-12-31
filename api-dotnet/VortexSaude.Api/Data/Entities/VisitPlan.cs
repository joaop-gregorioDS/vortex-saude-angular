using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class VisitPlan
{
    public string Id { get; set; } = null!;

    public string CycleId { get; set; } = null!;

    public string AgentId { get; set; } = null!;

    public string? BlockId { get; set; }

    public string? PropertyId { get; set; }

    public DateTime PlannedDate { get; set; }

    public int Target { get; set; }
}
