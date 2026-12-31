using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApacProvider
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Cnes { get; set; } = null!;

    public string? City { get; set; }
}
