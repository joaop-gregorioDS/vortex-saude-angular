using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class PanelCall
{
    public string Id { get; set; } = null!;

    public string PatientInitials { get; set; } = null!;

    public string Sector { get; set; } = null!;

    public string? UnitId { get; set; }

    public string? Room { get; set; }

    public DateTime CalledAt { get; set; }
}
