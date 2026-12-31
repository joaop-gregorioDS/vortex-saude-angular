using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class UnitProcedure
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string ProcedureCode { get; set; } = null!;
}
