using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TransportSupport
{
    public string Id { get; set; } = null!;

    public string Number { get; set; } = null!;

    public string RouteId { get; set; } = null!;

    public string DestCity { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string? CompanionId { get; set; }

    public DateTime FromDate { get; set; }

    public DateTime ToDate { get; set; }

    public int Days { get; set; }

    public string ProcedureCode { get; set; } = null!;

    public string? CompanionProcedureCode { get; set; }

    public double Total { get; set; }
}
