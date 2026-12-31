using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class MsgRecipient
{
    public string Id { get; set; } = null!;

    public string Trigger { get; set; } = null!;

    public string Channel { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Address { get; set; } = null!;

    public string CidPrefixes { get; set; } = null!;
}
