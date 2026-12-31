using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class DentalProcSetting
{
    public string Id { get; set; } = null!;

    public string Code { get; set; } = null!;

    public bool Active { get; set; }

    public bool RequiresTooth { get; set; }

    public bool RequiresFace { get; set; }

    public string Dentition { get; set; } = null!;
}
