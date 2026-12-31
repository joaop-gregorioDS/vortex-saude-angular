using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SanitaryLicense
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string EstablishmentId { get; set; } = null!;

    public int Year { get; set; }

    public string? Cnae { get; set; }

    public string? AccountantId { get; set; }

    public DateTime IssuedAt { get; set; }

    public DateTime ValidUntil { get; set; }

    public double Fee { get; set; }

    public bool Paid { get; set; }

    public DateTime? PaidAt { get; set; }

    public string? Services { get; set; }

    public DateTime? NextInspection { get; set; }

    public DateTime? LastInspection { get; set; }

    public string Status { get; set; } = null!;
}
