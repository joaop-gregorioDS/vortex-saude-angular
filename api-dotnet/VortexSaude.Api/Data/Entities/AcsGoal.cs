using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class AcsGoal
{
    public string Id { get; set; } = null!;

    public string? AgentId { get; set; }

    public string Month { get; set; } = null!;

    public int Families { get; set; }

    public int Members { get; set; }

    public int Gestantes { get; set; }

    public int Hipertensos { get; set; }

    public int Diabeticos { get; set; }

    public int Hanseniase { get; set; }

    public int Tuberculose { get; set; }

    public int Desnutricao { get; set; }
}
