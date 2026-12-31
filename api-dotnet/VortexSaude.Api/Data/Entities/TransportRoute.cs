using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class TransportRoute
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string DestinationId { get; set; } = null!;

    public string? UnitId { get; set; }

    public string? SpecialtyId { get; set; }

    public string? ProfessionalName { get; set; }

    public double DailyValue { get; set; }

    public double UnitValue { get; set; }

    public string? VehicleId { get; set; }

    public string? ContractId { get; set; }

    public string? Covenant { get; set; }

    public string? ProcedureCode { get; set; }

    public string? BillingProfessional { get; set; }

    public bool Active { get; set; }
}
