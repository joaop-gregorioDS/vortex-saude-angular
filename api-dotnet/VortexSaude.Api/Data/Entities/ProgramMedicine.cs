using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ProgramMedicine
{
    public string Id { get; set; } = null!;

    public string ProgramId { get; set; } = null!;

    public string ItemId { get; set; } = null!;
}
