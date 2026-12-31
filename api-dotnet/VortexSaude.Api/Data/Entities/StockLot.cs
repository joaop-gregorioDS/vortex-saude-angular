using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class StockLot
{
    public string Id { get; set; } = null!;

    public string ItemId { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string Lot { get; set; } = null!;

    public DateTime Expiry { get; set; }

    public int Qty { get; set; }

    public double Cost { get; set; }

    public bool Blocked { get; set; }

    public virtual Item Item { get; set; } = null!;

    public virtual ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();

    public virtual Unit Unit { get; set; } = null!;
}
