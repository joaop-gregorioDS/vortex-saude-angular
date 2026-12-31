using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApacAudit
{
    public string Id { get; set; } = null!;

    public string LaudoId { get; set; } = null!;

    public string Auditor { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Notes { get; set; } = null!;
}
