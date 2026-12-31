using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ContractItem
{
    public string Id { get; set; } = null!;

    public string ContractId { get; set; } = null!;

    public string Code { get; set; } = null!;

    public double Value { get; set; }

    public int? LimitQty { get; set; }
}
