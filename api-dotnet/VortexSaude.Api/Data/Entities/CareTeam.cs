using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CareTeam
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public bool Active { get; set; }

    public virtual ICollection<CareTeamMember> CareTeamMembers { get; set; } = new List<CareTeamMember>();
}
