using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Microarea
{
    public string Id { get; set; } = null!;

    public string AreaId { get; set; } = null!;

    public string Code { get; set; } = null!;

    public string Name { get; set; } = null!;

    public bool Active { get; set; }

    public DateTime? InactiveAt { get; set; }
}
