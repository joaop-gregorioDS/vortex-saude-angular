using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CancerResult
{
    public string Id { get; set; } = null!;

    public string RequestId { get; set; } = null!;

    public DateTime ResultedAt { get; set; }

    public string Data { get; set; } = null!;

    public string Category { get; set; } = null!;

    public string? Lab { get; set; }

    public string Responsible { get; set; } = null!;

    public DateTime? NextDueAt { get; set; }

    public string? Alert { get; set; }
}
