using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProcedureOccupation
{
    public string Id { get; set; } = null!;

    public string Code { get; set; } = null!;

    public string Cbo { get; set; } = null!;

    public string Competence { get; set; } = null!;
}
