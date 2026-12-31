using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FleetVehicle
{
    public string Id { get; set; } = null!;

    public string Plate { get; set; } = null!;

    public string Chassis { get; set; } = null!;

    public string Brand { get; set; } = null!;

    public string Model { get; set; } = null!;

    public string RequiredCnh { get; set; } = null!;

    public int Capacity { get; set; }

    public bool SeatMap { get; set; }

    public bool Active { get; set; }
}
