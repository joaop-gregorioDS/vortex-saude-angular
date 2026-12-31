using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TfdTravel
{
    public string Id { get; set; } = null!;

    public string TfdId { get; set; } = null!;

    public string City { get; set; } = null!;

    public DateTime At { get; set; }

    public string? Notes { get; set; }

    public bool Done { get; set; }
}
