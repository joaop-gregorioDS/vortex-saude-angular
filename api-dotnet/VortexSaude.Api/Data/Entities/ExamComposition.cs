using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ExamComposition
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Items { get; set; } = null!;
}
