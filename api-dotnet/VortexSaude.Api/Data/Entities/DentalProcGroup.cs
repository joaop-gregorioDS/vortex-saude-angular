using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class DentalProcGroup
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? ProfessionalId { get; set; }

    public string Codes { get; set; } = null!;
}
