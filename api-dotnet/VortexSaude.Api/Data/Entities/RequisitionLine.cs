using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class RequisitionLine
{
    public string Id { get; set; } = null!;

    public string RequisitionId { get; set; } = null!;

    public string ItemId { get; set; } = null!;

    public int Qty { get; set; }

    public int ServedQty { get; set; }

    public string? Note { get; set; }

    public virtual StockRequisition Requisition { get; set; } = null!;
}
