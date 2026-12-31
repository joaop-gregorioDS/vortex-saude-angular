using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ContractTax
{
    public string Id { get; set; } = null!;

    public string ContractId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public double Pct { get; set; }
}
