using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TeamMember
{
    public string Id { get; set; } = null!;

    public string TeamId { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public string? Role { get; set; }

    public DateTime Since { get; set; }

    public DateTime? Until { get; set; }
}
