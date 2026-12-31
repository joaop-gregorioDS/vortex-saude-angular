using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FoodMarker
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Band { get; set; } = null!;

    public string Answers { get; set; } = null!;

    public string? By { get; set; }
}
