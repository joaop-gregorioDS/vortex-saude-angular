using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProfCertificate
{
    public string Id { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public string Fingerprint { get; set; } = null!;

    public string Serial { get; set; } = null!;

    public string Subject { get; set; } = null!;

    public string Issuer { get; set; } = null!;

    public DateTime NotBefore { get; set; }

    public DateTime NotAfter { get; set; }

    public string Pem { get; set; } = null!;

    public bool Active { get; set; }

    public string? RevokedReason { get; set; }

    public DateTime RegisteredAt { get; set; }
}
