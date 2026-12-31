using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Specialty
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Cbo { get; set; }

    public int? MinAge { get; set; }

    public int? MaxAge { get; set; }

    public string? Guidance { get; set; }

    public int? CarenciaDays { get; set; }

    public int? ValidityDays { get; set; }

    public virtual ICollection<Agendum> Agenda { get; set; } = new List<Agendum>();

    public virtual ICollection<Professional> Professionals { get; set; } = new List<Professional>();
}
