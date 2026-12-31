using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Requester
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Cpf { get; set; }

    public string? Cns { get; set; }

    public DateTime? BirthDate { get; set; }

    public string? Sex { get; set; }

    public string? Contact { get; set; }

    public string? Council { get; set; }

    public string? SpecialtyId { get; set; }

    public string? UnitId { get; set; }
}
