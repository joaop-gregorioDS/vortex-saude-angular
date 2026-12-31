using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AutoSchedRule
{
    public string Id { get; set; } = null!;

    public string Label { get; set; } = null!;

    public string? Kind { get; set; }

    public string? SpecialtyId { get; set; }

    public string? ProcedureCode { get; set; }

    public string Access { get; set; } = null!;

    public int MinDays { get; set; }

    public int? MaxDays { get; set; }

    public int? DailyLimit { get; set; }

    public bool Active { get; set; }
}
