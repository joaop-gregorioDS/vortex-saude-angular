using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class MsgProvider
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Channel { get; set; } = null!;

    public string Driver { get; set; } = null!;

    public string Config { get; set; } = null!;

    public int Priority { get; set; }

    public bool Active { get; set; }
}
