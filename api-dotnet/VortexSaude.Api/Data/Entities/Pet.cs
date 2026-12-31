using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Pet
{
    public string Id { get; set; } = null!;

    public string DwellingId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Sex { get; set; } = null!;

    public int AgeMonths { get; set; }

    public string Species { get; set; } = null!;

    public string? Breed { get; set; }

    public string? Coat { get; set; }

    public string Status { get; set; } = null!;
}
