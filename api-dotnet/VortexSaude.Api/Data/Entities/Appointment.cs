using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Appointment
{
    public string Id { get; set; } = null!;

    public string? AgendaId { get; set; }

    public string PatientId { get; set; } = null!;

    public string? UnitId { get; set; }

    public string? SpecialtyId { get; set; }

    public string? ProcedureCode { get; set; }

    public string Kind { get; set; } = null!;

    public DateTime Date { get; set; }

    public string Time { get; set; } = null!;

    public string Status { get; set; } = null!;

    public int Priority { get; set; }

    public string? Notes { get; set; }

    public string? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }

    public bool IsEncaixe { get; set; }

    public string EncaixeAuth { get; set; } = null!;

    public string? SubstitutedPatientId { get; set; }

    public DateTime? SubstitutedAt { get; set; }

    public string? CancelReason { get; set; }

    public DateTime? CancelledAt { get; set; }

    public string? GroupId { get; set; }

    public string? OriginUnitId { get; set; }

    public int Span { get; set; }

    public string? SessionGroupId { get; set; }

    public int? SessionNo { get; set; }

    public int? SessionTotal { get; set; }

    public DateTime? AuthValidUntil { get; set; }

    public string? Cids { get; set; }

    public string? VoucherCode { get; set; }

    public string? UserGroupId { get; set; }

    public string? AgreementId { get; set; }

    public double? AgreementValue { get; set; }

    public string? TeamId { get; set; }

    public string? RiskLevel { get; set; }

    public int Qty { get; set; }

    public bool Auto { get; set; }

    public string? RequesterId { get; set; }

    public string? ReasonId { get; set; }

    public string? EsusLocal { get; set; }

    public double? ChargeValue { get; set; }

    public virtual Agendum? Agenda { get; set; }

    public virtual Patient Patient { get; set; } = null!;
}
