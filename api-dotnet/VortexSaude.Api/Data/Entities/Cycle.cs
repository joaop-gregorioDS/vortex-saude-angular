using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Cycle
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Activity { get; set; } = null!;

    public DateTime FromDate { get; set; }

    public DateTime ToDate { get; set; }
}
