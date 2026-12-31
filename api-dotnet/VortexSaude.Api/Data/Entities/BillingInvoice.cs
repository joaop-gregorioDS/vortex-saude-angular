using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class BillingInvoice
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string Competence { get; set; } = null!;

    public string? ContractId { get; set; }

    public string? UnitId { get; set; }

    public string Kind { get; set; } = null!;

    public double Gross { get; set; }

    public double Taxes { get; set; }

    public double Total { get; set; }

    public string Status { get; set; } = null!;

    public string? ApprovedBy { get; set; }

    public string Lines { get; set; } = null!;

    public DateTime At { get; set; }

    public virtual ICollection<InvoicePayment> InvoicePayments { get; set; } = new List<InvoicePayment>();
}
