using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ZoonosisType
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Marker { get; set; } = null!;
}
