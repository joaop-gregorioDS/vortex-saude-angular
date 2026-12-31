using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class MsgLog
{
    public string Id { get; set; } = null!;

    public string Direction { get; set; } = null!;

    public string Channel { get; set; } = null!;

    public string Trigger { get; set; } = null!;

    public string? PatientId { get; set; }

    public string Recipient { get; set; } = null!;

    public string? Subject { get; set; }

    public string Body { get; set; } = null!;

    public string Status { get; set; } = null!;

    public DateTime ScheduledFor { get; set; }

    public DateTime? SentAt { get; set; }

    public string? ProviderId { get; set; }

    public string? ExternalId { get; set; }

    public string? Error { get; set; }

    public string? AppointmentId { get; set; }

    public string? ReplyAction { get; set; }

    public string? By { get; set; }

    public DateTime CreatedAt { get; set; }
}
