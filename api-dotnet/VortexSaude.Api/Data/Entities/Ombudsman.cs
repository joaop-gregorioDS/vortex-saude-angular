using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Ombudsman
{
    public string Id { get; set; } = null!;

    public string Protocol { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string Subject { get; set; } = null!;

    public string Text { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? Response { get; set; }

    public DateTime At { get; set; }
}
