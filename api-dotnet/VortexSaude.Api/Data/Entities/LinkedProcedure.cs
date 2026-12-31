using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class LinkedProcedure
{
    public string Id { get; set; } = null!;

    public string MainCode { get; set; } = null!;

    public string LinkedCode { get; set; } = null!;
}
