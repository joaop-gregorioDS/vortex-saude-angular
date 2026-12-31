using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class EstabDocument
{
    public string Id { get; set; } = null!;

    public string EstablishmentId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Mime { get; set; } = null!;

    public string DataUrl { get; set; } = null!;

    public DateTime At { get; set; }
}
