using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Property
{
    public string Id { get; set; } = null!;

    public string? BlockId { get; set; }

    public string Kind { get; set; } = null!;

    public string Street { get; set; } = null!;

    public string? Number { get; set; }

    public double? Lat { get; set; }

    public double? Lng { get; set; }

    public string QrToken { get; set; } = null!;

    public bool Active { get; set; }
}
