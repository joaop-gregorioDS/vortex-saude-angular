using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class PurchaseRequest
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? Note { get; set; }

    public DateTime? ExpectedDate { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual ICollection<PurchaseLine> PurchaseLines { get; set; } = new List<PurchaseLine>();
}
