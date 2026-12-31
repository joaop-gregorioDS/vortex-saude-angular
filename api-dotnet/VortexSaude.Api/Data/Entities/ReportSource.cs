using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ReportSource
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Description { get; set; }

    public string? GroupId { get; set; }

    public string Kind { get; set; } = null!;

    public string? Sql { get; set; }

    public string? Wizard { get; set; }

    public string? Layout { get; set; }

    public bool Active { get; set; }

    public string? Roles { get; set; }

    public string? UserIds { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}
