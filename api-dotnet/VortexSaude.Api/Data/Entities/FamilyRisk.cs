using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FamilyRisk
{
    public string Id { get; set; } = null!;

    public string FamilyId { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Items { get; set; } = null!;

    public int Score { get; set; }

    public string RiskClass { get; set; } = null!;

    public string? By { get; set; }
}
