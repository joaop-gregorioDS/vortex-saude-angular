using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class PpiAggregate
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Codes { get; set; } = null!;

    public string Status { get; set; } = null!;
}
