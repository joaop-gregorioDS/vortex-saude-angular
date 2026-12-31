using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SampleStep
{
    public string Id { get; set; } = null!;

    public string SampleId { get; set; } = null!;

    public string Step { get; set; } = null!;

    public string? By { get; set; }

    public DateTime At { get; set; }
}
