using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Accountant
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string? Crc { get; set; }

    public string? Phone { get; set; }

    public string? Email { get; set; }
}
