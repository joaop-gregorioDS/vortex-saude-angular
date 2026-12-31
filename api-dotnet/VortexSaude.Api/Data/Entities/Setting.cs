using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Setting
{
    public string Key { get; set; } = null!;

    public string Value { get; set; } = null!;
}
