using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CostCenter
{
    public string Id { get; set; } = null!;

    public string Code { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? UnitId { get; set; }

    public bool Active { get; set; }
}
