using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Block
{
    public string Id { get; set; } = null!;

    public string LocalityId { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string? Polygon { get; set; }
}
