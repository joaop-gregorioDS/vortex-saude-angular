using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Inspection
{
    public string Id { get; set; } = null!;

    public string? PlanId { get; set; }

    public string? ClientId { get; set; }

    public string PropertyId { get; set; } = null!;

    public string AgentId { get; set; } = null!;

    public string? CycleId { get; set; }

    public string Kind { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Status { get; set; } = null!;

    public bool Focus { get; set; }

    public double LarvicideG { get; set; }

    public string? MotiveId { get; set; }

    public string Data { get; set; } = null!;

    public bool QrScanned { get; set; }
}
