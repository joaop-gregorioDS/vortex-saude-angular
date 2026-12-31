using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AgreementProcedure
{
    public string Id { get; set; } = null!;

    public string AgreementId { get; set; } = null!;

    public string ProcedureCode { get; set; } = null!;

    public double Value { get; set; }

    public bool IsDefault { get; set; }

    public virtual Agreement Agreement { get; set; } = null!;
}
