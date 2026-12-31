using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Unit
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Cnes { get; set; }

    public string Type { get; set; } = null!;

    public int? Population { get; set; }

    public double? AdminFeePct { get; set; }

    public bool BillsBpa { get; set; }

    public bool ControlsContracts { get; set; }

    public bool SpendControl { get; set; }

    public bool Defaulting { get; set; }

    public bool PriorityEnabled { get; set; }

    public string? Region { get; set; }

    public virtual ICollection<Professional> Professionals { get; set; } = new List<Professional>();

    public virtual ICollection<StockLot> StockLots { get; set; } = new List<StockLot>();

    public virtual ICollection<User> Users { get; set; } = new List<User>();
}
