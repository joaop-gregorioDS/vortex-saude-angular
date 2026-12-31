using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AppointmentEvent
{
    public string Id { get; set; } = null!;

    public string AppointmentId { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Detail { get; set; } = null!;

    public string? By { get; set; }

    public DateTime At { get; set; }
}
