using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class NotifContact
{
    public string Id { get; set; } = null!;

    public string NotificationId { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Relation { get; set; } = null!;

    public string? Phone { get; set; }

    public string? PatientId { get; set; }
}
