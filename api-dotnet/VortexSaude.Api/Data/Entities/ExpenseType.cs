using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ExpenseType
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public double UnitValue { get; set; }

    public string Kind { get; set; } = null!;

    public string GroupName { get; set; } = null!;
}
