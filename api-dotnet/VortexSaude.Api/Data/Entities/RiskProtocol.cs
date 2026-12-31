using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class RiskProtocol
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Rules { get; set; } = null!;

    public int DefaultLevel { get; set; }

    public bool Active { get; set; }
}
