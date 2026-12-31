using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Manufacturer
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Cnpj { get; set; }

    public bool Active { get; set; }
}
