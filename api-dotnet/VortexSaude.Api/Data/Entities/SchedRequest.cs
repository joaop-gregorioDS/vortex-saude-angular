using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SchedRequest
{
    public string Id { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string? SpecialtyId { get; set; }

    public string? ProcedureCode { get; set; }

    public string? OriginUnitId { get; set; }

    public bool External { get; set; }

    public string? Municipality { get; set; }

    public string? RequesterName { get; set; }

    public string? RequesterEntity { get; set; }

    public string? LabName { get; set; }

    public string? LabCnes { get; set; }

    public bool WithoutEncounter { get; set; }

    public string? Notes { get; set; }

    public string Status { get; set; } = null!;

    public string? AppointmentId { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }
}
