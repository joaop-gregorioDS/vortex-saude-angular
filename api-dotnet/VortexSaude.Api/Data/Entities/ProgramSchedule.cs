using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProgramSchedule
{
    public string Id { get; set; } = null!;

    public string EnrollmentId { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Label { get; set; } = null!;

    public string? ItemId { get; set; }

    public int PeriodDays { get; set; }

    public DateTime? LastDone { get; set; }

    public DateTime NextDue { get; set; }
}
