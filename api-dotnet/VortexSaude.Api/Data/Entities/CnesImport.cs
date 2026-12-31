using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CnesImport
{
    public string Id { get; set; } = null!;

    public string Summary { get; set; } = null!;

    public int Errors { get; set; }

    public string? By { get; set; }

    public DateTime At { get; set; }
}
