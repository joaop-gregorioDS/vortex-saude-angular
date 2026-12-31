using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class StockRequisition
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string FromUnitId { get; set; } = null!;

    public string ToUnitId { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? CostCenterId { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? ServedAt { get; set; }

    public string? ServedBy { get; set; }

    public virtual ICollection<RequisitionLine> RequisitionLines { get; set; } = new List<RequisitionLine>();
}
