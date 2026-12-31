using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class OmbCase
{
    public string Id { get; set; } = null!;

    public string Protocol { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Origin { get; set; } = null!;

    public string Complainant { get; set; } = null!;

    public string? Contact { get; set; }

    public string? PatientId { get; set; }

    public bool Anonymous { get; set; }

    public string? UnitId { get; set; }

    public string? Sector { get; set; }

    public string? ProfessionalId { get; set; }

    public string? ProfessionalName { get; set; }

    public string Subject { get; set; } = null!;

    public string Description { get; set; } = null!;

    public string Priority { get; set; } = null!;

    public DateTime Deadline { get; set; }

    public string Status { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public DateTime? ClosedAt { get; set; }
}
