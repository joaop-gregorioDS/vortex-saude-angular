using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class CustomValue
{
    public string Id { get; set; } = null!;

    public string FieldId { get; set; } = null!;

    public string EntityId { get; set; } = null!;

    public string Value { get; set; } = null!;
}
