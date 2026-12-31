using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AttachmentLink
{
    public string Id { get; set; } = null!;

    public string AttachmentId { get; set; } = null!;

    public string OwnerType { get; set; } = null!;

    public string OwnerId { get; set; } = null!;

    public DateTime At { get; set; }
}
