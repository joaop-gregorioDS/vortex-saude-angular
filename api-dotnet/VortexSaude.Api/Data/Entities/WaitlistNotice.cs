using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class WaitlistNotice
{
    public string Id { get; set; } = null!;

    public string EntryId { get; set; } = null!;

    public string? StageId { get; set; }

    public string Kind { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public DateTime? CheckedAt { get; set; }

    public string? CheckedBy { get; set; }
}
