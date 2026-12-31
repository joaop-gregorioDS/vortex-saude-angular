using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class UnitService
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string? ContractId { get; set; }

    public string? Covenant { get; set; }
}
