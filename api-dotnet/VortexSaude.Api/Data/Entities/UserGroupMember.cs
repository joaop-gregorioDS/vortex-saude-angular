using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class UserGroupMember
{
    public string Id { get; set; } = null!;

    public string GroupId { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public virtual UserGroup Group { get; set; } = null!;
}
