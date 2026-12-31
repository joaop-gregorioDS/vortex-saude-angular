using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class PurchaseLine
{
    public string Id { get; set; } = null!;

    public string RequestId { get; set; } = null!;

    public string ItemId { get; set; } = null!;

    public int Qty { get; set; }

    public int ReceivedQty { get; set; }

    public string? Note { get; set; }

    public virtual PurchaseRequest Request { get; set; } = null!;
}
