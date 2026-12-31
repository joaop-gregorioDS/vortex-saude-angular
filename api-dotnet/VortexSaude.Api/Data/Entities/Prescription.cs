using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Prescription
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string EncounterId { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string Items { get; set; } = null!;

    public bool Controlled { get; set; }

    public string QrToken { get; set; } = null!;

    public bool Dispensed { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual Encounter Encounter { get; set; } = null!;
}
