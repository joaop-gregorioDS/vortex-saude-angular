using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AccessProtocol
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Kind { get; set; } = null!;

    public string? SpecialtyIds { get; set; }

    public string? ProcedureCodes { get; set; }

    public string? RequesterSpecialtyIds { get; set; }

    public string? Keywords { get; set; }

    public bool CidRequired { get; set; }

    public bool ReturnNeedsExpected { get; set; }

    public bool Active { get; set; }

    public virtual ICollection<ProtocolPosition> ProtocolPositions { get; set; } = new List<ProtocolPosition>();

    public virtual ICollection<ProtocolQuestion> ProtocolQuestions { get; set; } = new List<ProtocolQuestion>();
}
