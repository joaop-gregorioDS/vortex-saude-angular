using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class UserGroup
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public bool Active { get; set; }

    public virtual ICollection<UserGroupMember> UserGroupMembers { get; set; } = new List<UserGroupMember>();
}
