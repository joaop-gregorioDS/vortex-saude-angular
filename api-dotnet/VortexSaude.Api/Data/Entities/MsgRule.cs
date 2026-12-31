using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class MsgRule
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Trigger { get; set; } = null!;

    public string Channel { get; set; } = null!;

    public string? Subject { get; set; }

    public string Body { get; set; } = null!;

    public int? DaysBefore { get; set; }

    public string? SendTime { get; set; }

    public string Specialties { get; set; } = null!;

    public string Units { get; set; } = null!;

    public string Professionals { get; set; } = null!;

    public string Exams { get; set; } = null!;

    public string Cbos { get; set; } = null!;

    public string ConfirmCodes { get; set; } = null!;

    public string CancelCodes { get; set; } = null!;

    public string CancelListCodes { get; set; } = null!;

    public string CancelReason { get; set; } = null!;

    public bool Active { get; set; }
}
