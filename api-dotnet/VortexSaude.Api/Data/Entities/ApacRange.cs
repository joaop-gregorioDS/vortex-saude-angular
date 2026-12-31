using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApacRange
{
    public string Id { get; set; } = null!;

    public string? ProviderId { get; set; }

    public int StartNum { get; set; }

    public int EndNum { get; set; }

    public int NextNum { get; set; }
}
