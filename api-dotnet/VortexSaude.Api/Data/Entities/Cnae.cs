using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Cnae
{
    public string Code { get; set; } = null!;

    public string Description { get; set; } = null!;

    public bool NeedsTechnical { get; set; }

    public bool Pharmacy { get; set; }

    public double Fee { get; set; }
}
