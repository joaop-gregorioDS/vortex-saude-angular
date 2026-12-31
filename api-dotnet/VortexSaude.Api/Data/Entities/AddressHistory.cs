using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AddressHistory
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string Snapshot { get; set; } = null!;

    public DateTime At { get; set; }

    public virtual Patient Patient { get; set; } = null!;
}
