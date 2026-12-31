using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AgendaBlock
{
    public string Id { get; set; } = null!;

    public string? AgendaId { get; set; }

    public string? ProfessionalId { get; set; }

    public string? UnitId { get; set; }

    public DateTime DateFrom { get; set; }

    public DateTime DateTo { get; set; }

    public string? TimeFrom { get; set; }

    public string? TimeTo { get; set; }

    public string Reason { get; set; } = null!;

    public string? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual Agendum? Agenda { get; set; }
}
