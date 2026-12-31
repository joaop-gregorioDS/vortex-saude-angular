using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class EncounterProcedure
{
    public string Id { get; set; } = null!;

    public string EncounterId { get; set; } = null!;

    public string Code { get; set; } = null!;

    public int Qty { get; set; }

    public bool Simple { get; set; }

    public string? Sector { get; set; }

    public string? UnitId { get; set; }

    public string? ProfessionalId { get; set; }

    public DateTime At { get; set; }

    public virtual Encounter Encounter { get; set; } = null!;
}
