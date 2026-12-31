using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TrustAnchor
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Fingerprint { get; set; } = null!;

    public string Pem { get; set; } = null!;

    public bool Active { get; set; }

    public DateTime AddedAt { get; set; }
}
