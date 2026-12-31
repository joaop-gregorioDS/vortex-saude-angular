using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CancerRequest
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string OriginUnitId { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public string Specialty { get; set; } = null!;

    public DateTime CollectedAt { get; set; }

    public DateTime RequestedAt { get; set; }

    public string Anamnese { get; set; } = null!;

    public string? ParentId { get; set; }

    public string Status { get; set; } = null!;

    public string? CancelReason { get; set; }
}
