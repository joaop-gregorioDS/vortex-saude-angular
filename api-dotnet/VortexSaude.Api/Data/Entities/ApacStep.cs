using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApacStep
{
    public string Id { get; set; } = null!;

    public string LaudoId { get; set; } = null!;

    public string Step { get; set; } = null!;

    public string Status { get; set; } = null!;

    public DateTime DoneAt { get; set; }

    public string Responsible { get; set; } = null!;

    public string? Notes { get; set; }
}
