using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AutoScheduleLog
{
    public string Id { get; set; } = null!;

    public DateTime At { get; set; }

    public string? EntryId { get; set; }

    public bool Ok { get; set; }

    public string Message { get; set; } = null!;

    public string? By { get; set; }
}
