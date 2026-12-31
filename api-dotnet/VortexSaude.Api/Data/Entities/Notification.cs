using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Notification
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string? Cid { get; set; }

    public string Agravo { get; set; } = null!;

    public string? UnitId { get; set; }

    public string? Professional { get; set; }

    public DateTime NotifiedAt { get; set; }

    public string Status { get; set; } = null!;

    public string? CloseReason { get; set; }

    public string? Severity { get; set; }

    public string Data { get; set; } = null!;

    public double? Lat { get; set; }

    public double? Lng { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }
}
