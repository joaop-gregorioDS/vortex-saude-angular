using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Family
{
    public string Id { get; set; } = null!;

    public string? DwellingId { get; set; }

    public string? ResponsibleId { get; set; }

    public bool Active { get; set; }

    public DateTime CreatedAt { get; set; }
}
