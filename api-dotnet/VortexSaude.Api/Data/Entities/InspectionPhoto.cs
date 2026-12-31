using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class InspectionPhoto
{
    public string Id { get; set; } = null!;

    public string InspectionId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Mime { get; set; } = null!;

    public string DataUrl { get; set; } = null!;

    public string? Caption { get; set; }

    public double? Lat { get; set; }

    public double? Lng { get; set; }

    public DateTime TakenAt { get; set; }
}
