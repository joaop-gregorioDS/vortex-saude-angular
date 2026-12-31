using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SlaughterInspection
{
    public string Id { get; set; } = null!;

    public string EstablishmentId { get; set; } = null!;

    public string Origin { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Animals { get; set; } = null!;
}
