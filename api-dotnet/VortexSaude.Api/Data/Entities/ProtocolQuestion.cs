using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProtocolQuestion
{
    public string Id { get; set; } = null!;

    public string ProtocolId { get; set; } = null!;

    public int Order { get; set; }

    public string Text { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string? Options { get; set; }

    public bool Required { get; set; }

    public string? MustBe { get; set; }

    public int Boost { get; set; }

    public virtual AccessProtocol Protocol { get; set; } = null!;
}
