using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class NotifTest
{
    public string Id { get; set; } = null!;

    public string NotificationId { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string Type { get; set; } = null!;

    public DateTime CollectedAt { get; set; }

    public string Result { get; set; } = null!;

    public string? Lab { get; set; }

    public string Source { get; set; } = null!;
}
