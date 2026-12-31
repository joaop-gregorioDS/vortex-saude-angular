using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class DailyDose
{
    public string Id { get; set; } = null!;

    public string PatientId { get; set; } = null!;

    public string ItemId { get; set; } = null!;

    public double DailyQty { get; set; }
}
