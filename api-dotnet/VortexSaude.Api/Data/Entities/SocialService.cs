using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SocialService
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string BenefitId { get; set; } = null!;

    public DateTime Date { get; set; }

    public string? UnitId { get; set; }

    public string? OriginUnitId { get; set; }

    public string? ProfessionalId { get; set; }

    public string AttendantName { get; set; } = null!;

    public string? SpecialtyId { get; set; }

    public string? Cid { get; set; }

    public int Qty { get; set; }

    public double? Value { get; set; }

    public string Reason { get; set; } = null!;

    public double? Income { get; set; }

    public int? FamilySize { get; set; }

    public string? Notes { get; set; }

    public string Extra { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? CancelReason { get; set; }
}
