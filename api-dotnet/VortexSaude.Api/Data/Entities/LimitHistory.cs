using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class LimitHistory
{
    public string Id { get; set; } = null!;

    public string Entity { get; set; } = null!;

    public string? UnitId { get; set; }

    public string? Ref { get; set; }

    public string Detail { get; set; } = null!;

    public string? By { get; set; }

    public DateTime At { get; set; }
}
