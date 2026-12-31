using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Form
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Description { get; set; }

    public bool Active { get; set; }

    public DateTime CreatedAt { get; set; }
}
