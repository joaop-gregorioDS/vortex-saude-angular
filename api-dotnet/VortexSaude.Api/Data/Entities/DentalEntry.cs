using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class DentalEntry
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string? EncounterId { get; set; }

    public string Tooth { get; set; } = null!;

    public string? Face { get; set; }

    public string Kind { get; set; } = null!;

    public string? Code { get; set; }

    public string? Situation { get; set; }

    public string? Detail { get; set; }

    public string Status { get; set; } = null!;

    public DateTime? PlannedFor { get; set; }

    public DateTime? DoneAt { get; set; }

    public string? ProfessionalId { get; set; }

    public string? UnitId { get; set; }

    public DateTime CreatedAt { get; set; }
}
