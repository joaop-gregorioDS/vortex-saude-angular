using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Attachment
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string DocType { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Mime { get; set; } = null!;

    public string DataUrl { get; set; } = null!;

    public string? Restricted { get; set; }

    public DateTime At { get; set; }

    public virtual Patient Patient { get; set; } = null!;
}
