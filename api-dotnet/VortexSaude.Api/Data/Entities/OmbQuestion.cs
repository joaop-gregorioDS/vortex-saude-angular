using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class OmbQuestion
{
    public string Id { get; set; } = null!;

    public string Text { get; set; } = null!;

    public string Type { get; set; } = null!;

    public bool Required { get; set; }

    public bool Active { get; set; }

    public int Position { get; set; }
}
