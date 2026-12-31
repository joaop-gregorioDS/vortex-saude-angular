using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProtocolPosition
{
    public string Id { get; set; } = null!;

    public string ProtocolId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public int Priority { get; set; }

    public int Order { get; set; }

    public virtual AccessProtocol Protocol { get; set; } = null!;
}
