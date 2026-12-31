using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CovidDaily
{
    public string Id { get; set; } = null!;

    public string NotificationId { get; set; } = null!;

    public string Date { get; set; } = null!;

    public string Symptoms { get; set; } = null!;

    public double? Temp { get; set; }

    public double? Sat { get; set; }

    public string Severity { get; set; } = null!;

    public bool ViaApp { get; set; }

    public string? By { get; set; }
}
