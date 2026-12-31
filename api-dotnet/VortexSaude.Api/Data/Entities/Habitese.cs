using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Habitese
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string Owner { get; set; } = null!;

    public string Address { get; set; } = null!;

    public int Units { get; set; }

    public double Fee { get; set; }

    public DateTime IssuedAt { get; set; }
}
