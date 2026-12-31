using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Patient
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string NameKey { get; set; } = null!;

    public string? SocialName { get; set; }

    public bool UseSocial { get; set; }

    public DateTime BirthDate { get; set; }

    public string Sex { get; set; } = null!;

    public string MotherName { get; set; } = null!;

    public string? FatherName { get; set; }

    public string? Cpf { get; set; }

    public string? Rg { get; set; }

    public string? Cns { get; set; }

    public string? Race { get; set; }

    public string? Nationality { get; set; }

    public string? Phone { get; set; }

    public string? Email { get; set; }

    public string? Cep { get; set; }

    public string? Street { get; set; }

    public string? Number { get; set; }

    public string? District { get; set; }

    public string? City { get; set; }

    public string? Uf { get; set; }

    public string? Area { get; set; }

    public string? Photo { get; set; }

    public bool Active { get; set; }

    public string? MergedIntoId { get; set; }

    public DateTime? InactiveAt { get; set; }

    public string? InactiveReason { get; set; }

    public string? HealthPlan { get; set; }

    public string? Workplace { get; set; }

    public string? Contacts { get; set; }

    public string? Observations { get; set; }

    public bool Homeless { get; set; }

    public string? MotherId { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual ICollection<AddressHistory> AddressHistories { get; set; } = new List<AddressHistory>();

    public virtual ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();

    public virtual ICollection<Attachment> Attachments { get; set; } = new List<Attachment>();

    public virtual ICollection<Encounter> Encounters { get; set; } = new List<Encounter>();

    public virtual ICollection<PatientNote> PatientNotes { get; set; } = new List<PatientNote>();

    public virtual ICollection<StockMovement> StockMovements { get; set; } = new List<StockMovement>();

    public virtual ICollection<VaccineApplication> VaccineApplications { get; set; } = new List<VaccineApplication>();

    public virtual ICollection<WaitlistEntry> WaitlistEntries { get; set; } = new List<WaitlistEntry>();
}
