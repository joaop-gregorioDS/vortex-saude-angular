using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class PreventiveExam
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Professional { get; set; } = null!;

    public string? BreastStatus { get; set; }

    public string? CervixStatus { get; set; }

    public string? Notes { get; set; }
}
