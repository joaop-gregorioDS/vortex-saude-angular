using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class WaitlistSituation
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public int LimitDays { get; set; }

    public bool Notify { get; set; }

    public string? Roles { get; set; }

    public bool Active { get; set; }
}
