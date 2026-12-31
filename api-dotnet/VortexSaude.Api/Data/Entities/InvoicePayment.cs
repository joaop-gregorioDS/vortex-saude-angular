using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class InvoicePayment
{
    public string Id { get; set; } = null!;

    public string InvoiceId { get; set; } = null!;

    public double Amount { get; set; }

    public string? Note { get; set; }

    public DateTime At { get; set; }

    public virtual BillingInvoice Invoice { get; set; } = null!;
}
