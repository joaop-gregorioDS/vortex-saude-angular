using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AmbStep
{
    public string Id { get; set; } = null!;

    public string RequestId { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public DateTime StartedAt { get; set; }

    public DateTime? EndedAt { get; set; }

    public string? Detail { get; set; }

    public string? Professional { get; set; }

    public string? Specialty { get; set; }

    public string? Procedure { get; set; }

    public string? AmbulanceId { get; set; }

    public string? Situation { get; set; }

    public string? DestUnitId { get; set; }

    public string? Supports { get; set; }
}
