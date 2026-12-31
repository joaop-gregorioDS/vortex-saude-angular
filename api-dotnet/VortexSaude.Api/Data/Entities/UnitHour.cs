using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class UnitHour
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public int Weekday { get; set; }

    public string Open { get; set; } = null!;

    public string Close { get; set; } = null!;
}
