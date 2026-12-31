using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SlotRule
{
    public string Id { get; set; } = null!;

    public string AgendaId { get; set; } = null!;

    public string? Time { get; set; }

    public string? Turn { get; set; }

    public string? ReasonId { get; set; }

    public string? ProcedureCodes { get; set; }

    public string? ProcedureGroupId { get; set; }

    public string Access { get; set; } = null!;

    public string? Roles { get; set; }

    public string? OriginUnits { get; set; }

    public string? Regions { get; set; }
}
