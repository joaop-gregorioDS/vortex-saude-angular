using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Professional
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Cns { get; set; }

    public string? Cbo { get; set; }

    public string? Council { get; set; }

    public string? SpecialtyId { get; set; }

    public string? UnitId { get; set; }

    public bool Active { get; set; }

    public virtual ICollection<Agendum> Agenda { get; set; } = new List<Agendum>();

    public virtual Specialty? Specialty { get; set; }

    public virtual Unit? Unit { get; set; }
}
