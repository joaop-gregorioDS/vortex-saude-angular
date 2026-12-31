using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TfdProcess
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public DateTime OpenedAt { get; set; }

    public string PatientId { get; set; } = null!;

    public string Professional { get; set; } = null!;

    public string Cid { get; set; } = null!;

    public string Treatment { get; set; } = null!;

    public string AttendanceType { get; set; } = null!;

    public string Justification { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? StatusNote { get; set; }

    public string? OriginUnitId { get; set; }

    public string? OriginCity { get; set; }

    public string? DestUnit { get; set; }

    public string? Specialty { get; set; }
}
