using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ExamRequest
{
    public string Id { get; set; } = null!;

    public string EncounterId { get; set; } = null!;

    public string ProcedureCode { get; set; } = null!;

    public string Status { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public virtual Encounter Encounter { get; set; } = null!;
}
