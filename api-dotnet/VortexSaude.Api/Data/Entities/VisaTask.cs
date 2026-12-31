using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class VisaTask
{
    public string Id { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string? EstablishmentId { get; set; }

    public string? CitizenName { get; set; }

    public string Motive { get; set; } = null!;

    public string Status { get; set; } = null!;

    public string? AssignedTo { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime DueAt { get; set; }

    public DateTime? ExecutedAt { get; set; }

    public string? ParentId { get; set; }

    public string Data { get; set; } = null!;
}
