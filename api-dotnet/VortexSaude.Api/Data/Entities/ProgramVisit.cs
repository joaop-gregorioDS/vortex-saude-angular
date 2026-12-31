using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProgramVisit
{
    public string Id { get; set; } = null!;

    public string EnrollmentId { get; set; } = null!;

    public string Stage { get; set; } = null!;

    public DateTime ReceivedAt { get; set; }

    public string? ReceivedBy { get; set; }

    public DateTime? AttendedAt { get; set; }

    public string? Professional { get; set; }

    public string Data { get; set; } = null!;

    public string? Notes { get; set; }
}
