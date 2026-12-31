using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Kit
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public bool Active { get; set; }

    public virtual ICollection<KitLine> KitLines { get; set; } = new List<KitLine>();
}
