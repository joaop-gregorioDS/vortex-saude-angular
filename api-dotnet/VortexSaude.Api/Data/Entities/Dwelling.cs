using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Dwelling
{
    public string Id { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Street { get; set; } = null!;

    public string? Number { get; set; }

    public string? District { get; set; }

    public string? Cep { get; set; }

    public string? MicroareaId { get; set; }

    public string? Housing { get; set; }

    public string? Water { get; set; }

    public string? Sewage { get; set; }

    public string? Garbage { get; set; }

    public bool Energy { get; set; }

    public int? Rooms { get; set; }

    public double? Lat { get; set; }

    public double? Lng { get; set; }

    public bool Active { get; set; }

    public DateTime? InactiveAt { get; set; }

    public string? InactiveReason { get; set; }

    public DateTime CreatedAt { get; set; }
}
