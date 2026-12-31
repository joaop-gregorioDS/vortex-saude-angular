using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FormQuestion
{
    public string Id { get; set; } = null!;

    public string FormId { get; set; } = null!;

    public string Text { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string? Options { get; set; }

    public bool Required { get; set; }

    public int Order { get; set; }
}
