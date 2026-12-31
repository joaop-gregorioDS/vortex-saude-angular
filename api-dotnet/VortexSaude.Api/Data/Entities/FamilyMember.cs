using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FamilyMember
{
    public string Id { get; set; } = null!;

    public string FamilyId { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string Kinship { get; set; } = null!;

    public DateTime Since { get; set; }

    public DateTime? Until { get; set; }
}
