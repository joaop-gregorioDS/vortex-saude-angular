using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class KitLine
{
    public string Id { get; set; } = null!;

    public string KitId { get; set; } = null!;

    public string ItemId { get; set; } = null!;

    public int Qty { get; set; }

    public virtual Kit Kit { get; set; } = null!;
}
