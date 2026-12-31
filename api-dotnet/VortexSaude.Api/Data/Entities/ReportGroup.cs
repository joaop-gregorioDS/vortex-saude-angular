using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ReportGroup
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Description { get; set; }

    public string Icon { get; set; } = null!;
}
