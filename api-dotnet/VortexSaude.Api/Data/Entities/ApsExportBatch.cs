using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApsExportBatch
{
    public string Id { get; set; } = null!;

    public string Competence { get; set; } = null!;

    public string Scope { get; set; } = null!;

    public string Mode { get; set; } = null!;

    public string FileName { get; set; } = null!;

    public string Content { get; set; } = null!;

    public int RecordCount { get; set; }

    public int Version { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }
}
