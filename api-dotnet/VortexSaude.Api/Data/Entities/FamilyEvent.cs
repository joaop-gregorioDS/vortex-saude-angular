using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FamilyEvent
{
    public string Id { get; set; } = null!;

    public string? FamilyId { get; set; }

    public string? DwellingId { get; set; }

    public string? PatientId { get; set; }

    public string Kind { get; set; } = null!;

    public string Detail { get; set; } = null!;

    public string? By { get; set; }

    public DateTime At { get; set; }
}
