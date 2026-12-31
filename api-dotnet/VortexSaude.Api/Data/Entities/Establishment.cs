using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Establishment
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Cnpj { get; set; }

    public string? Cnae { get; set; }

    public string? Activities { get; set; }

    public string? Street { get; set; }

    public string? Number { get; set; }

    public string? District { get; set; }

    public string? City { get; set; }

    public double? Lat { get; set; }

    public double? Lng { get; set; }

    public DateTime? OpenedAt { get; set; }

    public bool Exempt { get; set; }

    public string? ExemptReason { get; set; }

    public bool Active { get; set; }

    public string? RespName { get; set; }

    public string? RespCpf { get; set; }

    public string? RespPhone { get; set; }

    public string? TechName { get; set; }

    public string? TechCouncil { get; set; }

    public string? AccountantId { get; set; }

    public DateTime CreatedAt { get; set; }
}
