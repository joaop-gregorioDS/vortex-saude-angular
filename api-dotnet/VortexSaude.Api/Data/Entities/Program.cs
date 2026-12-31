using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Program
{
    public string Id { get; set; } = null!;

    public string Code { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Level { get; set; } = null!;

    public string? Template { get; set; }

    public string? SexRule { get; set; }

    public bool Active { get; set; }
}
