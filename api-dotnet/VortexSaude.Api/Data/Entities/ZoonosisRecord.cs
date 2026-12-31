using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ZoonosisRecord
{
    public string Id { get; set; } = null!;

    public string TypeId { get; set; } = null!;

    public string? PropertyId { get; set; }

    public double? Lat { get; set; }

    public double? Lng { get; set; }

    public DateTime Date { get; set; }

    public int Qty { get; set; }

    public string? Notes { get; set; }
}
