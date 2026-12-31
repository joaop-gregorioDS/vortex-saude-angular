using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Trip
{
    public string Id { get; set; } = null!;

    public string RouteId { get; set; } = null!;

    public string? ScheduleId { get; set; }

    public DateTime Date { get; set; }

    public string Depart { get; set; } = null!;

    public string? VehicleId { get; set; }

    public string? DriverId { get; set; }

    public string Status { get; set; } = null!;

    public string? Notes { get; set; }

    public string? Billing { get; set; }
}
