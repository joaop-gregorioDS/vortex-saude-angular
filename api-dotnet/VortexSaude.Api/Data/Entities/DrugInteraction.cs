using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class DrugInteraction
{
    public string Id { get; set; } = null!;

    public string A { get; set; } = null!;

    public string B { get; set; } = null!;

    public string Severity { get; set; } = null!;

    public string Text { get; set; } = null!;
}
