using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Contract
{
    public string Id { get; set; } = null!;

    public string Provider { get; set; } = null!;

    public string? Cnpj { get; set; }

    public DateTime? ValidUntil { get; set; }

    public double LimitValue { get; set; }

    public int LimitQty { get; set; }

    public double UsedValue { get; set; }

    public int UsedQty { get; set; }

    public string? Notes { get; set; }

    public string? FundSource { get; set; }

    public string? Covenant { get; set; }

    public string Status { get; set; } = null!;
}
