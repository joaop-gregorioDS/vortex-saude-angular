using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AnimalAggression
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Place { get; set; } = null!;

    public string VictimName { get; set; } = null!;

    public string? PatientId { get; set; }

    public string Species { get; set; } = null!;

    public string AnimalDesc { get; set; } = null!;

    public string? Owner { get; set; }

    public string? Notes { get; set; }
}
