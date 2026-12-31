using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class NotifFollowUp
{
    public string Id { get; set; } = null!;

    public string NotificationId { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string Text { get; set; } = null!;

    public string? By { get; set; }

    public DateTime At { get; set; }
}
