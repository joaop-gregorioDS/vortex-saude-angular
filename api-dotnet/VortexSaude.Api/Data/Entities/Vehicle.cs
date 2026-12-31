using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Vehicle
{
    public string Id { get; set; } = null!;

    public string Plate { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string OwnerName { get; set; } = null!;

    public string? EstablishmentId { get; set; }

    public bool Active { get; set; }
}
