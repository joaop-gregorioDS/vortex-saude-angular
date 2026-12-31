using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class OnCallShift
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public DateTime StartAt { get; set; }

    public DateTime EndAt { get; set; }

    public string? Note { get; set; }
}
