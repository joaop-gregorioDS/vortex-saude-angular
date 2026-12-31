using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class RxTemplate
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? SpecialtyId { get; set; }

    public string Items { get; set; } = null!;
}
