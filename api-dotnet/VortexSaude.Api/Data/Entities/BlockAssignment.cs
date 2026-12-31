using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class BlockAssignment
{
    public string Id { get; set; } = null!;

    public string AgentId { get; set; } = null!;

    public string BlockId { get; set; } = null!;

    public DateTime Since { get; set; }

    public DateTime? Until { get; set; }
}
