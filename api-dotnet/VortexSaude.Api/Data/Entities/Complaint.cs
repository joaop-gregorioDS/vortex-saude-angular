using System;
using System.Collections.Generic;

namespace VortexSaude.Api.Data.Entities;

public partial class Complaint
{
    public string Id { get; set; } = null!;

    public string? AssignedAgentId { get; set; }

    public string Number { get; set; } = null!;

    public string Domain { get; set; } = null!;

    public string? EstablishmentId { get; set; }

    public string? CitizenName { get; set; }

    public string? PatientId { get; set; }

    public string? PropertyId { get; set; }

    public string? MotiveId { get; set; }

    public string Complainant { get; set; } = null!;

    public string Description { get; set; } = null!;

    public string Status { get; set; } = null!;

    public double? Lat { get; set; }

    public double? Lng { get; set; }

    public string? Address { get; set; }

    public string Data { get; set; } = null!;

    public DateTime ReceivedAt { get; set; }
}
