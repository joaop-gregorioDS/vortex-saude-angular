using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AmbInactivity
{
    public string Id { get; set; } = null!;

    public string AmbulanceId { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public DateTime StartedAt { get; set; }

    public DateTime? EndedAt { get; set; }

    public string Description { get; set; } = null!;
}
