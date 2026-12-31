using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class WaitlistEntry
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string? SpecialtyId { get; set; }

    public string? ProcedureCode { get; set; }

    public string Kind { get; set; } = null!;

    public int Priority { get; set; }

    public string Status { get; set; } = null!;

    public string? OriginUnit { get; set; }

    public string? Notes { get; set; }

    public DateTime RequestedAt { get; set; }

    public string? RegulatedBy { get; set; }

    public DateTime? RegulatedAt { get; set; }

    public string? ProtocolId { get; set; }

    public string? RequesterId { get; set; }

    public string? DestUnit { get; set; }

    public string? Cid { get; set; }

    public bool IsReturn { get; set; }

    public DateTime? ExpectedDate { get; set; }

    public string AccessVia { get; set; } = null!;

    public bool PriorityLocked { get; set; }

    public string? PriorityCriterion { get; set; }

    public int? ManualOrder { get; set; }

    public string? PositionName { get; set; }

    public string Situation { get; set; } = null!;

    public string? PrevStatus { get; set; }

    public string? AppointmentId { get; set; }

    public string LaudoType { get; set; } = null!;

    public string? Laudo { get; set; }

    public string? Answers { get; set; }

    public string? Justification { get; set; }

    public string? UnifiedInto { get; set; }

    public int Sessions { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual Patient Patient { get; set; } = null!;

    public virtual ICollection<WaitlistStage> WaitlistStages { get; set; } = new List<WaitlistStage>();
}
