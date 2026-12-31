using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class LoginLog
{
    public string Id { get; set; } = null!;

    public string? UserId { get; set; }

    public string Identifier { get; set; } = null!;

    public string? Ip { get; set; }

    public bool Success { get; set; }

    public string? Reason { get; set; }

    public DateTime At { get; set; }
}
