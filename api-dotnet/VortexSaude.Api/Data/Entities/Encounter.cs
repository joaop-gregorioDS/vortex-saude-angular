using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Encounter
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string? ProfessionalId { get; set; }

    public string? ProfessionalName { get; set; }

    public string? UnitId { get; set; }

    public string Type { get; set; } = null!;

    public string Status { get; set; } = null!;

    public DateTime ArrivedAt { get; set; }

    public DateTime? StartedAt { get; set; }

    public DateTime? EndedAt { get; set; }

    public int? RiskLevel { get; set; }

    public string? Complaint { get; set; }

    public string? Vitals { get; set; }

    public string? Subjective { get; set; }

    public string? Objective { get; set; }

    public string? Assessment { get; set; }

    public string? Plan { get; set; }

    public string? Cid { get; set; }

    public string? ProcedureCode { get; set; }

    public string? Sector { get; set; }

    public string? AppointmentId { get; set; }

    public DateTime? TriagedAt { get; set; }

    public string? Ciap { get; set; }

    public string? Hypothesis { get; set; }

    public string? Prognosis { get; set; }

    public string? Preventive { get; set; }

    public string? NursingCare { get; set; }

    public bool Confidential { get; set; }

    public string? ConfGroup { get; set; }

    public bool Offline { get; set; }

    public virtual ICollection<EncounterProcedure> EncounterProcedures { get; set; } = new List<EncounterProcedure>();

    public virtual ICollection<ExamRequest> ExamRequests { get; set; } = new List<ExamRequest>();

    public virtual Patient Patient { get; set; } = null!;

    public virtual ICollection<Prescription> Prescriptions { get; set; } = new List<Prescription>();
}
