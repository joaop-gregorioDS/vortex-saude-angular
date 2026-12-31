using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AmbRequest
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public DateTime OccurredAt { get; set; }

    public string Reason { get; set; } = null!;

    public string RequesterName { get; set; } = null!;

    public string? RequesterPhone { get; set; }

    public string? PatientId { get; set; }

    public string PatientName { get; set; } = null!;

    public string Origin { get; set; } = null!;

    public string Address { get; set; } = null!;

    public string City { get; set; } = null!;

    public string? Belongings { get; set; }

    public string? UnitId { get; set; }

    public string Status { get; set; } = null!;

    public DateTime OpenedAt { get; set; }

    public DateTime? ClosedAt { get; set; }

    public string? CloseType { get; set; }

    public string? CloseNote { get; set; }
}
