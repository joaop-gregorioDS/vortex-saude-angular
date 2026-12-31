using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class VaccineApplication
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string VaccineId { get; set; } = null!;

    public string Dose { get; set; } = null!;

    public string? Lot { get; set; }

    public string? GroupName { get; set; }

    public string? UnitId { get; set; }

    public string? AppliedBy { get; set; }

    public DateTime Date { get; set; }

    public virtual Patient Patient { get; set; } = null!;

    public virtual Vaccine Vaccine { get; set; } = null!;
}
