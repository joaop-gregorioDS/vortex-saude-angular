using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class PatientMerge
{
    public string Id { get; set; } = null!;

    public string KeptId { get; set; } = null!;

    public string RemovedId { get; set; } = null!;

    public string UserName { get; set; } = null!;

    public string Snapshot { get; set; } = null!;

    public DateTime At { get; set; }
}
