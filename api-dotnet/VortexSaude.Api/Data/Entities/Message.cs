using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Message
{
    public string Id { get; set; } = null!;

    public string FromId { get; set; } = null!;

    public string FromName { get; set; } = null!;

    public string ToId { get; set; } = null!;

    public string Subject { get; set; } = null!;

    public string Body { get; set; } = null!;

    public DateTime? ReadAt { get; set; }

    public bool DeletedByTo { get; set; }

    public DateTime At { get; set; }
}
