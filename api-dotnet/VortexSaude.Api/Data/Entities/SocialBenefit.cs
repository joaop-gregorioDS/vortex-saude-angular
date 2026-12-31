using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SocialBenefit
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public bool ControlsValue { get; set; }

    public double? UnitValue { get; set; }

    public bool BillsBpa { get; set; }

    public string? ProcedureCode { get; set; }

    public bool RequiresCid { get; set; }

    public bool Sensitive { get; set; }

    public int? MaxPerMonth { get; set; }

    public bool Active { get; set; }
}
