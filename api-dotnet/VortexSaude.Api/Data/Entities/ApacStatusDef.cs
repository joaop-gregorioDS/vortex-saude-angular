using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApacStatusDef
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public int Position { get; set; }

    public string Kind { get; set; } = null!;
}
