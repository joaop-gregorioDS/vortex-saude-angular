using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class LabSample
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string OriginUnitId { get; set; } = null!;

    public string? EstablishmentId { get; set; }

    public string Location { get; set; } = null!;

    public DateTime CollectedAt { get; set; }

    public string Analyses { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? Results { get; set; }

    public string? Conclusion { get; set; }

    public bool Alert { get; set; }

    public bool NewCollection { get; set; }

    public string? DeliveredTo { get; set; }

    public DateTime? DeliveredAt { get; set; }

    public DateTime CreatedAt { get; set; }
}
