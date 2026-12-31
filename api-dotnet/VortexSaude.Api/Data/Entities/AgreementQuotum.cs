using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AgreementQuotum
{
    public string Id { get; set; } = null!;

    public string AgreementId { get; set; } = null!;

    public string Month { get; set; } = null!;

    public int LimitQty { get; set; }

    public double LimitValue { get; set; }

    public int UsedQty { get; set; }

    public double UsedValue { get; set; }
}
