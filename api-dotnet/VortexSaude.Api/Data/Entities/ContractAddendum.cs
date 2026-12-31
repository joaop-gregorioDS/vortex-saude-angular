using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ContractAddendum
{
    public string Id { get; set; } = null!;

    public string ContractId { get; set; } = null!;

    public double AddValue { get; set; }

    public int AddQty { get; set; }

    public DateTime? NewValidUntil { get; set; }

    public string? Note { get; set; }

    public string? By { get; set; }

    public DateTime At { get; set; }
}
