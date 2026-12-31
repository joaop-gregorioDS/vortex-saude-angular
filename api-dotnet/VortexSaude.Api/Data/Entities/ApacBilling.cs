using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApacBilling
{
    public string Id { get; set; } = null!;

    public string LaudoId { get; set; } = null!;

    public string Competence { get; set; } = null!;

    public string ProcedureId { get; set; } = null!;

    public string Specialty { get; set; } = null!;

    public int Qty { get; set; }
}
