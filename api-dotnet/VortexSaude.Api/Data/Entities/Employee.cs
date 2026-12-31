using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Employee
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Cpf { get; set; } = null!;

    public string? Rg { get; set; }

    public string Role { get; set; } = null!;

    public string? CnhNumber { get; set; }

    public string? CnhCategory { get; set; }

    public DateTime? CnhExpires { get; set; }

    public bool Active { get; set; }
}
