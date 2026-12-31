using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class UnitCnesService
{
    public string Id { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public string ServiceCode { get; set; } = null!;

    public string Classification { get; set; } = null!;
}
