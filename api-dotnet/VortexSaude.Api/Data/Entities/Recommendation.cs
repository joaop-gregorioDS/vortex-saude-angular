using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Recommendation
{
    public string Id { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string? UnitId { get; set; }

    public string? ProcedureCode { get; set; }

    public string Text { get; set; } = null!;
}
