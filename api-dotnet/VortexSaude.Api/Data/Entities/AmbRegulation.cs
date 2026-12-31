using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AmbRegulation
{
    public string Id { get; set; } = null!;

    public string RequestId { get; set; } = null!;

    public string Professional { get; set; } = null!;

    public int PainScale { get; set; }

    public string RiskClass { get; set; } = null!;

    public string Details { get; set; } = null!;

    public string? Procedures { get; set; }

    public DateTime StartedAt { get; set; }

    public DateTime? EndedAt { get; set; }
}
