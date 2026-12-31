using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class OmbStep
{
    public string Id { get; set; } = null!;

    public string CaseId { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Responsible { get; set; } = null!;

    public string Opinion { get; set; } = null!;

    public string StatusAfter { get; set; } = null!;

    public DateTime CreatedAt { get; set; }
}
