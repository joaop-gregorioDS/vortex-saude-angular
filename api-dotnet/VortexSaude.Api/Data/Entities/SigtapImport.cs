using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class SigtapImport
{
    public string Id { get; set; } = null!;

    public string Competence { get; set; } = null!;

    public int Inserted { get; set; }

    public int Updated { get; set; }

    public int Unchanged { get; set; }

    public int Ignored { get; set; }

    public int Errors { get; set; }

    public int Occupations { get; set; }

    public string? By { get; set; }

    public DateTime At { get; set; }
}
