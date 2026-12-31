using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class EpiGroup
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Cids { get; set; } = null!;
}
