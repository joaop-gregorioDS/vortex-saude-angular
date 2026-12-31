using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ScheduleRecommendation
{
    public string Id { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Text { get; set; } = null!;

    public string? Complement { get; set; }

    public string? UnitId { get; set; }

    public string? ProfessionalId { get; set; }

    public string? SpecialtyId { get; set; }

    public string? ProcedureCode { get; set; }

    public bool Active { get; set; }
}
