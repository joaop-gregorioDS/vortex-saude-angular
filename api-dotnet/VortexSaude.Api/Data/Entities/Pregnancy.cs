using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Pregnancy
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public DateTime Dum { get; set; }

    public DateTime Dpp { get; set; }

    public DateTime? EndedAt { get; set; }

    public string Risk { get; set; } = null!;
}
