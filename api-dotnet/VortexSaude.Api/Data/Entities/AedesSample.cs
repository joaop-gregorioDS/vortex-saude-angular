using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AedesSample
{
    public string Id { get; set; } = null!;

    public string InspectionId { get; set; } = null!;

    public string Species { get; set; } = null!;

    public string Stage { get; set; } = null!;

    public string Result { get; set; } = null!;

    public string? By { get; set; }

    public DateTime AnalyzedAt { get; set; }
}
