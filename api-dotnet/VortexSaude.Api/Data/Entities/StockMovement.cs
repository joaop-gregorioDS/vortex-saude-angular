using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class StockMovement
{
    public string Id { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string ItemId { get; set; } = null!;

    public string? LotId { get; set; }

    public string UnitId { get; set; } = null!;

    public string? ToUnitId { get; set; }

    public int Qty { get; set; }

    public string? PatientId { get; set; }

    public string? PrescriptionNumber { get; set; }

    public string? Reason { get; set; }

    public string? UserName { get; set; }

    public string? CostCenterId { get; set; }

    public string? RequisitionId { get; set; }

    public DateTime At { get; set; }

    public virtual Item Item { get; set; } = null!;

    public virtual StockLot? Lot { get; set; }

    public virtual Patient? Patient { get; set; }
}
