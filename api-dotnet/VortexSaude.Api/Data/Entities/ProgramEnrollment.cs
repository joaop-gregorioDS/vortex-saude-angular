using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProgramEnrollment
{
    public string Id { get; set; } = null!;

    public string ProgramId { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public DateTime EnrolledAt { get; set; }

    public DateTime? ExitedAt { get; set; }

    public string? ExitReason { get; set; }

    public string Data { get; set; } = null!;
}
