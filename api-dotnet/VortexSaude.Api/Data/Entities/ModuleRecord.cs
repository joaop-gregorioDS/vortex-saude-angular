using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ModuleRecord
{
    public string Id { get; set; } = null!;

    public string Module { get; set; } = null!;

    public string Title { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string Data { get; set; } = null!;

    public string? CreatedBy { get; set; }

    public DateTime At { get; set; }
}
