using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class UnitSector
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public bool Active { get; set; }
}
