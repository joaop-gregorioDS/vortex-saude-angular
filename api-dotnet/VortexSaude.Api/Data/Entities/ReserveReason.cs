using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ReserveReason
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Color { get; set; } = null!;

    public bool Active { get; set; }

    public virtual ICollection<AgendaReserve> AgendaReserves { get; set; } = new List<AgendaReserve>();
}
