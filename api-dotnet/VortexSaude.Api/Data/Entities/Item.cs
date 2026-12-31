using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Item
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string? ActiveIngredient { get; set; }

    public string? GroupName { get; set; }

    public bool Controlled { get; set; }

    public bool Antimicrobial { get; set; }

    public string? List344 { get; set; }

    public int MinStock { get; set; }

    public string UnitMeasure { get; set; } = null!;

    public string? ManufacturerId { get; set; }

    public virtual ICollection<StockLot> StockLots { get; set; } = new List<StockLot>();

    public virtual ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();
}
