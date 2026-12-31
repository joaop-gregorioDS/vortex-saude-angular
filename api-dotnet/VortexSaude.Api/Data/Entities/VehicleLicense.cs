using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class VehicleLicense
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string VehicleId { get; set; } = null!;

    public string LicenseType { get; set; } = null!;

    public DateTime IssuedAt { get; set; }

    public DateTime ValidUntil { get; set; }

    public double Fee { get; set; }
}
