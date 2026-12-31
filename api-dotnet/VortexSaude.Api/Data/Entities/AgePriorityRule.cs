using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AgePriorityRule
{
    public string Id { get; set; } = null!;

    public string Label { get; set; } = null!;

    public int MinAge { get; set; }

    public int? MaxAge { get; set; }

    public int Priority { get; set; }

    public bool Active { get; set; }
}
