using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CustomField
{
    public string Id { get; set; } = null!;

    public string Entity { get; set; } = null!;

    public string Key { get; set; } = null!;

    public string Label { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string? Options { get; set; }

    public bool Required { get; set; }

    public bool Active { get; set; }
}
