using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ClinicalAlert
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Text { get; set; } = null!;

    public string? ItemName { get; set; }

    public bool Active { get; set; }

    public string? By { get; set; }

    public DateTime CreatedAt { get; set; }
}
