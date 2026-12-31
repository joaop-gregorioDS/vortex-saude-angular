using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CareTeamMember
{
    public string Id { get; set; } = null!;

    public string TeamId { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public string? SpecialtyId { get; set; }

    public string? ProcedureCode { get; set; }

    public string? AgreementId { get; set; }

    public virtual CareTeam Team { get; set; } = null!;
}
