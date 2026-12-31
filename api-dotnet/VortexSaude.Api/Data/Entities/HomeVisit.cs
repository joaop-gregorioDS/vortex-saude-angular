using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class HomeVisit
{
    public string Id { get; set; } = null!;

    public string DwellingId { get; set; } = null!;

    public string? FamilyId { get; set; }

    public string? PatientId { get; set; }

    public string AgentId { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Shift { get; set; } = null!;

    public string Reasons { get; set; } = null!;

    public string Outcome { get; set; } = null!;

    public string? Guidance { get; set; }

    public double? Lat { get; set; }

    public double? Lng { get; set; }

    public string? Measures { get; set; }

    public string Device { get; set; } = null!;
}
