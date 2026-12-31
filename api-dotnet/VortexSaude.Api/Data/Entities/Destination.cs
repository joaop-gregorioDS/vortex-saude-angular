using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Destination
{
    public string Id { get; set; } = null!;

    public string City { get; set; } = null!;

    public string Uf { get; set; } = null!;

    public string Place { get; set; } = null!;

    public double Km { get; set; }
}
