using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class PatientNote
{
    public string Id { get; set; } = null!;

    public string? PatientId { get; set; }

    public string UserId { get; set; } = null!;

    public string UserName { get; set; } = null!;

    public string Text { get; set; } = null!;

    public DateTime At { get; set; }

    public virtual Patient? Patient { get; set; }
}
