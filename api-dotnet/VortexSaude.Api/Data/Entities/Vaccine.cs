using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Vaccine
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public int Doses { get; set; }

    public virtual ICollection<VaccineApplication> VaccineApplications { get; set; } = new List<VaccineApplication>();
}
