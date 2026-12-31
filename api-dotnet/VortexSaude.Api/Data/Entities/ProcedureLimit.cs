using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProcedureLimit
{
    public string Id { get; set; } = null!;

    public string ProcedureCode { get; set; } = null!;

    public string Month { get; set; } = null!;

    public double LimitValue { get; set; }

    public double UsedValue { get; set; }
}
