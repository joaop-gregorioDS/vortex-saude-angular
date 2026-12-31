using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AttachmentRule
{
    public string Id { get; set; } = null!;

    public string? Cbo { get; set; }

    public string? ProcedureCode { get; set; }

    public string DocType { get; set; } = null!;

    public bool Required { get; set; }
}
