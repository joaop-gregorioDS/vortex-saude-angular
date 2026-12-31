using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class WaitlistStage
{
    public string Id { get; set; } = null!;

    public string EntryId { get; set; } = null!;

    public string Situation { get; set; } = null!;

    public DateTime At { get; set; }

    public string? Responsible { get; set; }

    public int Priority { get; set; }

    public string? PriorityLevel { get; set; }

    public string? Condition { get; set; }

    public string? Justification { get; set; }

    public string? Observation { get; set; }

    public virtual WaitlistEntry Entry { get; set; } = null!;
}
