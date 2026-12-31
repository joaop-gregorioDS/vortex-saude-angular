using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Agendum
{
    public string Id { get; set; } = null!;

    public string ProfessionalId { get; set; } = null!;

    public string SpecialtyId { get; set; } = null!;

    public string UnitId { get; set; } = null!;

    public DateTime Date { get; set; }

    public string StartTime { get; set; } = null!;

    public int IntervalMin { get; set; }

    public int Slots { get; set; }

    public int Reserved { get; set; }

    public string SlotType { get; set; } = null!;

    public bool AllowEncaixe { get; set; }

    public bool EncaixeLimited { get; set; }

    public int EncaixeLimit { get; set; }

    public int? MaxDaysAhead { get; set; }

    public int? MinAge { get; set; }

    public int? MaxAge { get; set; }

    public bool IgnoreHoliday { get; set; }

    public bool InternalOnly { get; set; }

    public string? RestrictOrigin { get; set; }

    public string? RestrictRoles { get; set; }

    public string? Room { get; set; }

    public string? RoomId { get; set; }

    public string? Obs { get; set; }

    public string Status { get; set; } = null!;

    public virtual ICollection<AgendaBlock> AgendaBlocks { get; set; } = new List<AgendaBlock>();

    public virtual ICollection<AgendaReserve> AgendaReserves { get; set; } = new List<AgendaReserve>();

    public virtual ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();

    public virtual Professional Professional { get; set; } = null!;

    public virtual Specialty Specialty { get; set; } = null!;
}
