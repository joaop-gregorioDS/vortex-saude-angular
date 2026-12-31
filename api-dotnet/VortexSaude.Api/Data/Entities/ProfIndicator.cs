using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProfIndicator
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Mode { get; set; } = null!;

    public string? Codes { get; set; }

    public string Unit { get; set; } = null!;

    public virtual ICollection<IndicatorEntry> IndicatorEntries { get; set; } = new List<IndicatorEntry>();
}
