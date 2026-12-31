using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ReasonDef
{
    public string Id { get; set; } = null!;

    public string Domain { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Fields { get; set; } = null!;

    public bool Active { get; set; }
}
