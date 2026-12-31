using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AgendaReserve
{
    public string Id { get; set; } = null!;

    public string AgendaId { get; set; } = null!;

    public string Time { get; set; } = null!;

    public string ReasonId { get; set; } = null!;

    public string? Roles { get; set; }

    public virtual Agendum Agenda { get; set; } = null!;

    public virtual ReserveReason Reason { get; set; } = null!;
}
