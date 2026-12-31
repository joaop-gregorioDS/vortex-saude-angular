using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class OmbSurveyResponse
{
    public string Id { get; set; } = null!;

    public string? PatientId { get; set; }

    public string? EncounterId { get; set; }

    public string? UnitId { get; set; }

    public string? ProfessionalId { get; set; }

    public DateTime AnsweredAt { get; set; }

    public string Answers { get; set; } = null!;

    public double? Average { get; set; }

    public string? By { get; set; }
}
