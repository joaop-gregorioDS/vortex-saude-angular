using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class RouteSchedule
{
    public string Id { get; set; } = null!;

    public string RouteId { get; set; } = null!;

    public int Weekday { get; set; }

    public string Depart { get; set; } = null!;

    public int Capacity { get; set; }

    public string? BoardingPlace { get; set; }
}
