using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProfessionalHour
{
    public string Id { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public int Weekday { get; set; }

    public string Start { get; set; } = null!;

    public string End { get; set; } = null!;
}
