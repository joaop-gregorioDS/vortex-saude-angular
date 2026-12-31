using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class MicroareaMember
{
    public string Id { get; set; } = null!;

    public string MicroareaId { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public string Role { get; set; } = null!;

    public DateTime Since { get; set; }

    public DateTime? Until { get; set; }
}
