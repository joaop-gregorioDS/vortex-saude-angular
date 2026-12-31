using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ExportLog
{
    public string Id { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Competence { get; set; } = null!;

    public string? Scope { get; set; }

    public int Count { get; set; }

    public DateTime At { get; set; }

    public string? By { get; set; }
}
