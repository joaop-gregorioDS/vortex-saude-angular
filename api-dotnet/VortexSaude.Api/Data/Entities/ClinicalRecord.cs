using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ClinicalRecord
{
    public string Id { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string? PatientId { get; set; }

    public string? EncounterId { get; set; }

    public string? UnitId { get; set; }

    public string Data { get; set; } = null!;

    public bool Confidential { get; set; }

    public string? ConfGroup { get; set; }

    public bool Offline { get; set; }

    public string Status { get; set; } = null!;

    public string? By { get; set; }

    public string? ByRole { get; set; }

    public string? ProfessionalId { get; set; }

    public DateTime RecordedAt { get; set; }

    public DateTime CreatedAt { get; set; }
}
