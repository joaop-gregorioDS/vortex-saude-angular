using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FuelEntry
{
    public string Id { get; set; } = null!;

    public string VehicleId { get; set; } = null!;

    public string? DriverId { get; set; }

    public string? RouteId { get; set; }

    public DateTime Date { get; set; }

    public double Km { get; set; }

    public double Liters { get; set; }

    public double Value { get; set; }

    public string FuelType { get; set; } = null!;
}
