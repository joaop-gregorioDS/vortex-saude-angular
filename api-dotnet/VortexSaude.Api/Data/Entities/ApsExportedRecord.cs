using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class ApsExportedRecord
{
    public string Id { get; set; } = null!;

    public string BatchId { get; set; } = null!;

    public string RecordType { get; set; } = null!;

    public string RecordId { get; set; } = null!;
}
