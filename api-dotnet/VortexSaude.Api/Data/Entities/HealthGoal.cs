using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class HealthGoal
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string Indicator { get; set; } = null!;

    public double? Min { get; set; }

    public double? Max { get; set; }

    public double? Target { get; set; }

    public string? Note { get; set; }
}
