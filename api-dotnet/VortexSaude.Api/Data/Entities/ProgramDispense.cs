using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProgramDispense
{
    public string Id { get; set; } = null!;

    public string EnrollmentId { get; set; } = null!;

    public string ItemId { get; set; } = null!;

    public int Qty { get; set; }

    public DateTime Date { get; set; }

    public string? By { get; set; }
}
