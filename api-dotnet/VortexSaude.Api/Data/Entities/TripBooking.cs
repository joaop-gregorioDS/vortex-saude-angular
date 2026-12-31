using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TripBooking
{
    public string Id { get; set; } = null!;

    public string TripId { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string? CompanionName { get; set; }

    public string? CompanionPatientId { get; set; }

    public int? Seat { get; set; }

    public int? CompanionSeat { get; set; }

    public string Motive { get; set; } = null!;

    public string? BoardingPlace { get; set; }

    public string Status { get; set; } = null!;

    public bool Spontaneous { get; set; }

    public string? TfdId { get; set; }

    public DateTime CreatedAt { get; set; }
}
