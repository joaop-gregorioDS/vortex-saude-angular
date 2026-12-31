using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class User
{
    public string Id { get; set; } = null!;

    public string Name { get; set; } = null!;

    public string Cpf { get; set; } = null!;

    public string Email { get; set; } = null!;

    public string Username { get; set; } = null!;

    public string PasswordHash { get; set; } = null!;

    public string Role { get; set; } = null!;

    public string? UnitId { get; set; }

    public bool Active { get; set; }

    public int FailedAttempts { get; set; }

    public DateTime? LockedUntil { get; set; }

    public DateTime PasswordChangedAt { get; set; }

    public int PasswordExpiresDays { get; set; }

    public bool MustChange { get; set; }

    public DateTime? TermAcceptedAt { get; set; }

    public string? AllowedStart { get; set; }

    public string? AllowedEnd { get; set; }

    public string? AllowedDays { get; set; }

    public bool BiometricEnabled { get; set; }

    public bool NotifyWaitlist { get; set; }

    public string? ScreenAccess { get; set; }

    public DateTime CreatedAt { get; set; }

    public string? ProfessionalId { get; set; }

    public string? WaitlistSpecialtyIds { get; set; }

    public string? WaitlistProcedureCodes { get; set; }

    public virtual ICollection<Session> Sessions { get; set; } = new List<Session>();

    public virtual Unit? Unit { get; set; }
}
