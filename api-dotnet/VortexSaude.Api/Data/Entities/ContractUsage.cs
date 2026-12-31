using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ContractUsage
{
    public string Id { get; set; } = null!;

    public string ContractId { get; set; } = null!;

    public string Competence { get; set; } = null!;

    public string Code { get; set; } = null!;

    public int Qty { get; set; }

    public double Value { get; set; }

    public double Complement { get; set; }

    public bool Performed { get; set; }

    public string? UnitId { get; set; }

    public string? Professional { get; set; }

    public string? Specialty { get; set; }

    public string Source { get; set; } = null!;
}
