using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Room
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public bool Active { get; set; }
}
