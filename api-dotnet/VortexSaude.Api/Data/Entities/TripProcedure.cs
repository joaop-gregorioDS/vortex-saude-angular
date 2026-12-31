using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TripProcedure
{
    public string Id { get; set; } = null!;

    public string TripId { get; set; } = null!;

    public string BookingId { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string Code { get; set; } = null!;

    public int Qty { get; set; }

    public bool Companion { get; set; }

    public double Value { get; set; }
}
