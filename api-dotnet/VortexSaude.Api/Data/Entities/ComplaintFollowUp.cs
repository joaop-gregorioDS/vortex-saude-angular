using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ComplaintFollowUp
{
    public string Id { get; set; } = null!;

    public string ComplaintId { get; set; } = null!;

    public string Text { get; set; } = null!;

    public string? By { get; set; }

    public DateTime At { get; set; }
}
