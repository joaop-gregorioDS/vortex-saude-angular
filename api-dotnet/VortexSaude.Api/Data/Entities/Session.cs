using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Session
{
    public string Id { get; set; } = null!;

    public string UserId { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public DateTime LastActivity { get; set; }

    public string? Ip { get; set; }

    public virtual User User { get; set; } = null!;
}
