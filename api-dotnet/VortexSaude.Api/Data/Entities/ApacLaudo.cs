using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApacLaudo
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string ProviderId { get; set; } = null!;

    public string Type { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string MainId { get; set; } = null!;

    public string Cid { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? Ceiling { get; set; }

    public string? ExpenseCity { get; set; }

    public string Data { get; set; } = null!;

    public string? ApacNumber { get; set; }

    public DateTime RequestedAt { get; set; }

    public DateTime? LaudoValidTo { get; set; }

    public DateTime? AuthValidFrom { get; set; }

    public DateTime? AuthValidTo { get; set; }

    public string? AuthorizedBy { get; set; }

    public DateTime? AuthorizedAt { get; set; }
}
