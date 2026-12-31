using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class FormResponse
{
    public string Id { get; set; } = null!;

    public string FormId { get; set; } = null!;

    public string? Subject { get; set; }

    public string Answers { get; set; } = null!;

    public string? By { get; set; }

    public DateTime At { get; set; }
}
