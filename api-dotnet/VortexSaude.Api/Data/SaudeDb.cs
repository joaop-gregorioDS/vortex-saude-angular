using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using VortexSaude.Api.Data.Entities;

namespace VortexSaude.Api.Data;

public partial class SaudeDb : DbContext
{
    public SaudeDb(DbContextOptions<SaudeDb> options)
        : base(options)
    {
    }

    public virtual DbSet<AccessProtocol> AccessProtocols { get; set; }

    public virtual DbSet<Accountant> Accountants { get; set; }

    public virtual DbSet<AcsGoal> AcsGoals { get; set; }

    public virtual DbSet<AddressHistory> AddressHistories { get; set; }

    public virtual DbSet<AedesSample> AedesSamples { get; set; }

    public virtual DbSet<AgePriorityRule> AgePriorityRules { get; set; }

    public virtual DbSet<AgendaBlock> AgendaBlocks { get; set; }

    public virtual DbSet<AgendaReserve> AgendaReserves { get; set; }

    public virtual DbSet<Agendum> Agenda { get; set; }

    public virtual DbSet<Agreement> Agreements { get; set; }

    public virtual DbSet<AgreementProcedure> AgreementProcedures { get; set; }

    public virtual DbSet<AgreementQuotum> AgreementQuota { get; set; }

    public virtual DbSet<AmbInactivity> AmbInactivities { get; set; }

    public virtual DbSet<AmbRegulation> AmbRegulations { get; set; }

    public virtual DbSet<AmbRequest> AmbRequests { get; set; }

    public virtual DbSet<AmbStep> AmbSteps { get; set; }

    public virtual DbSet<Ambulance> Ambulances { get; set; }

    public virtual DbSet<AnimalAggression> AnimalAggressions { get; set; }

    public virtual DbSet<ApacAudit> ApacAudits { get; set; }

    public virtual DbSet<ApacBilling> ApacBillings { get; set; }

    public virtual DbSet<ApacCompat> ApacCompats { get; set; }

    public virtual DbSet<ApacLaudo> ApacLaudos { get; set; }

    public virtual DbSet<ApacLaudoProc> ApacLaudoProcs { get; set; }

    public virtual DbSet<ApacProcedure> ApacProcedures { get; set; }

    public virtual DbSet<ApacProvider> ApacProviders { get; set; }

    public virtual DbSet<ApacRange> ApacRanges { get; set; }

    public virtual DbSet<ApacStatusDef> ApacStatusDefs { get; set; }

    public virtual DbSet<ApacStep> ApacSteps { get; set; }

    public virtual DbSet<Appointment> Appointments { get; set; }

    public virtual DbSet<AppointmentEvent> AppointmentEvents { get; set; }

    public virtual DbSet<ApsExportBatch> ApsExportBatches { get; set; }

    public virtual DbSet<ApsExportedRecord> ApsExportedRecords { get; set; }

    public virtual DbSet<Area> Areas { get; set; }

    public virtual DbSet<Attachment> Attachments { get; set; }

    public virtual DbSet<AttachmentLink> AttachmentLinks { get; set; }

    public virtual DbSet<AttachmentRule> AttachmentRules { get; set; }

    public virtual DbSet<AuditLog> AuditLogs { get; set; }

    public virtual DbSet<AutoSchedRule> AutoSchedRules { get; set; }

    public virtual DbSet<AutoScheduleLog> AutoScheduleLogs { get; set; }

    public virtual DbSet<BillingInvoice> BillingInvoices { get; set; }

    public virtual DbSet<Block> Blocks { get; set; }

    public virtual DbSet<BlockAssignment> BlockAssignments { get; set; }

    public virtual DbSet<CancerRequest> CancerRequests { get; set; }

    public virtual DbSet<CancerResult> CancerResults { get; set; }

    public virtual DbSet<CareTeam> CareTeams { get; set; }

    public virtual DbSet<CareTeamMember> CareTeamMembers { get; set; }

    public virtual DbSet<ClinicalAlert> ClinicalAlerts { get; set; }

    public virtual DbSet<ClinicalRecord> ClinicalRecords { get; set; }

    public virtual DbSet<Cnae> Cnaes { get; set; }

    public virtual DbSet<CnesImport> CnesImports { get; set; }

    public virtual DbSet<Complaint> Complaints { get; set; }

    public virtual DbSet<ComplaintFollowUp> ComplaintFollowUps { get; set; }

    public virtual DbSet<Contract> Contracts { get; set; }

    public virtual DbSet<ContractAddendum> ContractAddenda { get; set; }

    public virtual DbSet<ContractItem> ContractItems { get; set; }

    public virtual DbSet<ContractTax> ContractTaxes { get; set; }

    public virtual DbSet<ContractUsage> ContractUsages { get; set; }

    public virtual DbSet<CostCenter> CostCenters { get; set; }

    public virtual DbSet<CovidDaily> CovidDailies { get; set; }

    public virtual DbSet<CustomField> CustomFields { get; set; }

    public virtual DbSet<CustomValue> CustomValues { get; set; }

    public virtual DbSet<Cycle> Cycles { get; set; }

    public virtual DbSet<DailyDose> DailyDoses { get; set; }

    public virtual DbSet<DentalEntry> DentalEntries { get; set; }

    public virtual DbSet<DentalProcGroup> DentalProcGroups { get; set; }

    public virtual DbSet<DentalProcSetting> DentalProcSettings { get; set; }

    public virtual DbSet<Destination> Destinations { get; set; }

    public virtual DbSet<DrugInteraction> DrugInteractions { get; set; }

    public virtual DbSet<Dwelling> Dwellings { get; set; }

    public virtual DbSet<Employee> Employees { get; set; }

    public virtual DbSet<Encounter> Encounters { get; set; }

    public virtual DbSet<EncounterProcedure> EncounterProcedures { get; set; }

    public virtual DbSet<EpiGroup> EpiGroups { get; set; }

    public virtual DbSet<EstabDocument> EstabDocuments { get; set; }

    public virtual DbSet<Establishment> Establishments { get; set; }

    public virtual DbSet<ExamComposition> ExamCompositions { get; set; }

    public virtual DbSet<ExamRequest> ExamRequests { get; set; }

    public virtual DbSet<ExpenseType> ExpenseTypes { get; set; }

    public virtual DbSet<ExportLog> ExportLogs { get; set; }

    public virtual DbSet<Family> Families { get; set; }

    public virtual DbSet<FamilyEvent> FamilyEvents { get; set; }

    public virtual DbSet<FamilyMember> FamilyMembers { get; set; }

    public virtual DbSet<FamilyRisk> FamilyRisks { get; set; }

    public virtual DbSet<FleetVehicle> FleetVehicles { get; set; }

    public virtual DbSet<FoodMarker> FoodMarkers { get; set; }

    public virtual DbSet<Form> Forms { get; set; }

    public virtual DbSet<FormQuestion> FormQuestions { get; set; }

    public virtual DbSet<FormResponse> FormResponses { get; set; }

    public virtual DbSet<FpoPlan> FpoPlans { get; set; }

    public virtual DbSet<FuelEntry> FuelEntries { get; set; }

    public virtual DbSet<Habitese> Habiteses { get; set; }

    public virtual DbSet<HealthGoal> HealthGoals { get; set; }

    public virtual DbSet<Holiday> Holidays { get; set; }

    public virtual DbSet<HomeVisit> HomeVisits { get; set; }

    public virtual DbSet<IndicatorEntry> IndicatorEntries { get; set; }

    public virtual DbSet<Inspection> Inspections { get; set; }

    public virtual DbSet<InspectionPhoto> InspectionPhotos { get; set; }

    public virtual DbSet<InvoicePayment> InvoicePayments { get; set; }

    public virtual DbSet<Item> Items { get; set; }

    public virtual DbSet<Kit> Kits { get; set; }

    public virtual DbSet<KitLine> KitLines { get; set; }

    public virtual DbSet<LabSample> LabSamples { get; set; }

    public virtual DbSet<LimitHistory> LimitHistories { get; set; }

    public virtual DbSet<LinkedProcedure> LinkedProcedures { get; set; }

    public virtual DbSet<Locality> Localities { get; set; }

    public virtual DbSet<LoginLog> LoginLogs { get; set; }

    public virtual DbSet<Manufacturer> Manufacturers { get; set; }

    public virtual DbSet<Message> Messages { get; set; }

    public virtual DbSet<Microarea> Microareas { get; set; }

    public virtual DbSet<MicroareaMember> MicroareaMembers { get; set; }

    public virtual DbSet<ModuleRecord> ModuleRecords { get; set; }

    public virtual DbSet<MsgLog> MsgLogs { get; set; }

    public virtual DbSet<MsgProvider> MsgProviders { get; set; }

    public virtual DbSet<MsgRecipient> MsgRecipients { get; set; }

    public virtual DbSet<MsgRule> MsgRules { get; set; }

    public virtual DbSet<NotifContact> NotifContacts { get; set; }

    public virtual DbSet<NotifFollowUp> NotifFollowUps { get; set; }

    public virtual DbSet<NotifTest> NotifTests { get; set; }

    public virtual DbSet<Notification> Notifications { get; set; }

    public virtual DbSet<OmbCase> OmbCases { get; set; }

    public virtual DbSet<OmbQuestion> OmbQuestions { get; set; }

    public virtual DbSet<OmbStep> OmbSteps { get; set; }

    public virtual DbSet<OmbSurveyResponse> OmbSurveyResponses { get; set; }

    public virtual DbSet<Ombudsman> Ombudsmen { get; set; }

    public virtual DbSet<OnCallShift> OnCallShifts { get; set; }

    public virtual DbSet<PanelCall> PanelCalls { get; set; }

    public virtual DbSet<Patient> Patients { get; set; }

    public virtual DbSet<PatientMerge> PatientMerges { get; set; }

    public virtual DbSet<PatientNote> PatientNotes { get; set; }

    public virtual DbSet<Pet> Pets { get; set; }

    public virtual DbSet<Ppi> Ppis { get; set; }

    public virtual DbSet<PpiAggregate> PpiAggregates { get; set; }

    public virtual DbSet<Pregnancy> Pregnancies { get; set; }

    public virtual DbSet<Prescription> Prescriptions { get; set; }

    public virtual DbSet<PreventiveExam> PreventiveExams { get; set; }

    public virtual DbSet<Procedure> Procedures { get; set; }

    public virtual DbSet<ProcedureGroup> ProcedureGroups { get; set; }

    public virtual DbSet<ProcedureLimit> ProcedureLimits { get; set; }

    public virtual DbSet<ProcedureOccupation> ProcedureOccupations { get; set; }

    public virtual DbSet<ProductionPlan> ProductionPlans { get; set; }

    public virtual DbSet<ProfCertificate> ProfCertificates { get; set; }

    public virtual DbSet<ProfIndicator> ProfIndicators { get; set; }

    public virtual DbSet<Professional> Professionals { get; set; }

    public virtual DbSet<ProfessionalHour> ProfessionalHours { get; set; }

    public virtual DbSet<Program> Programs { get; set; }

    public virtual DbSet<ProgramDispense> ProgramDispenses { get; set; }

    public virtual DbSet<ProgramEnrollment> ProgramEnrollments { get; set; }

    public virtual DbSet<ProgramMedicine> ProgramMedicines { get; set; }

    public virtual DbSet<ProgramSchedule> ProgramSchedules { get; set; }

    public virtual DbSet<ProgramVisit> ProgramVisits { get; set; }

    public virtual DbSet<Property> Properties { get; set; }

    public virtual DbSet<ProtocolPosition> ProtocolPositions { get; set; }

    public virtual DbSet<ProtocolQuestion> ProtocolQuestions { get; set; }

    public virtual DbSet<PurchaseLine> PurchaseLines { get; set; }

    public virtual DbSet<PurchaseRequest> PurchaseRequests { get; set; }

    public virtual DbSet<Quotum> Quota { get; set; }

    public virtual DbSet<ReasonDef> ReasonDefs { get; set; }

    public virtual DbSet<Recommendation> Recommendations { get; set; }

    public virtual DbSet<ReportGroup> ReportGroups { get; set; }

    public virtual DbSet<ReportSource> ReportSources { get; set; }

    public virtual DbSet<Requester> Requesters { get; set; }

    public virtual DbSet<Requirement> Requirements { get; set; }

    public virtual DbSet<RequisitionLine> RequisitionLines { get; set; }

    public virtual DbSet<ReserveReason> ReserveReasons { get; set; }

    public virtual DbSet<RiskProtocol> RiskProtocols { get; set; }

    public virtual DbSet<Room> Rooms { get; set; }

    public virtual DbSet<RouteQuotum> RouteQuota { get; set; }

    public virtual DbSet<RouteSchedule> RouteSchedules { get; set; }

    public virtual DbSet<RxTemplate> RxTemplates { get; set; }

    public virtual DbSet<SampleStep> SampleSteps { get; set; }

    public virtual DbSet<SanitaryLicense> SanitaryLicenses { get; set; }

    public virtual DbSet<SchedRequest> SchedRequests { get; set; }

    public virtual DbSet<ScheduleRecommendation> ScheduleRecommendations { get; set; }

    public virtual DbSet<Session> Sessions { get; set; }

    public virtual DbSet<Setting> Settings { get; set; }

    public virtual DbSet<SigtapImport> SigtapImports { get; set; }

    public virtual DbSet<SlaughterInspection> SlaughterInspections { get; set; }

    public virtual DbSet<SlotRule> SlotRules { get; set; }

    public virtual DbSet<SocialBenefit> SocialBenefits { get; set; }

    public virtual DbSet<SocialService> SocialServices { get; set; }

    public virtual DbSet<Specialty> Specialties { get; set; }

    public virtual DbSet<SpendLimit> SpendLimits { get; set; }

    public virtual DbSet<StockCompetence> StockCompetences { get; set; }

    public virtual DbSet<StockLot> StockLots { get; set; }

    public virtual DbSet<StockMovement> StockMovements { get; set; }

    public virtual DbSet<StockRequisition> StockRequisitions { get; set; }

    public virtual DbSet<Team> Teams { get; set; }

    public virtual DbSet<TeamMember> TeamMembers { get; set; }

    public virtual DbSet<TfdProcess> TfdProcesses { get; set; }

    public virtual DbSet<TfdTravel> TfdTravels { get; set; }

    public virtual DbSet<TransportRoute> TransportRoutes { get; set; }

    public virtual DbSet<TransportSupport> TransportSupports { get; set; }

    public virtual DbSet<Trip> Trips { get; set; }

    public virtual DbSet<TripBooking> TripBookings { get; set; }

    public virtual DbSet<TripExpense> TripExpenses { get; set; }

    public virtual DbSet<TripProcedure> TripProcedures { get; set; }

    public virtual DbSet<TrustAnchor> TrustAnchors { get; set; }

    public virtual DbSet<Unit> Units { get; set; }

    public virtual DbSet<UnitCnesService> UnitCnesServices { get; set; }

    public virtual DbSet<UnitHour> UnitHours { get; set; }

    public virtual DbSet<UnitProcedure> UnitProcedures { get; set; }

    public virtual DbSet<UnitSector> UnitSectors { get; set; }

    public virtual DbSet<UnitService> UnitServices { get; set; }

    public virtual DbSet<User> Users { get; set; }

    public virtual DbSet<UserGroup> UserGroups { get; set; }

    public virtual DbSet<UserGroupMember> UserGroupMembers { get; set; }

    public virtual DbSet<Vaccine> Vaccines { get; set; }

    public virtual DbSet<VaccineApplication> VaccineApplications { get; set; }

    public virtual DbSet<Vehicle> Vehicles { get; set; }

    public virtual DbSet<VehicleLicense> VehicleLicenses { get; set; }

    public virtual DbSet<VisaTask> VisaTasks { get; set; }

    public virtual DbSet<VisitPlan> VisitPlans { get; set; }

    public virtual DbSet<VisitReason> VisitReasons { get; set; }

    public virtual DbSet<WaitlistEntry> WaitlistEntries { get; set; }

    public virtual DbSet<WaitlistNotice> WaitlistNotices { get; set; }

    public virtual DbSet<WaitlistSituation> WaitlistSituations { get; set; }

    public virtual DbSet<WaitlistStage> WaitlistStages { get; set; }

    public virtual DbSet<ZoonosisRecord> ZoonosisRecords { get; set; }

    public virtual DbSet<ZoonosisType> ZoonosisTypes { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AccessProtocol>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AccessProtocol_pkey");

            entity.ToTable("AccessProtocol");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.CidRequired).HasColumnName("cidRequired");
            entity.Property(e => e.Keywords).HasColumnName("keywords");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'CONSULTA'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.ProcedureCodes).HasColumnName("procedureCodes");
            entity.Property(e => e.RequesterSpecialtyIds).HasColumnName("requesterSpecialtyIds");
            entity.Property(e => e.ReturnNeedsExpected).HasColumnName("returnNeedsExpected");
            entity.Property(e => e.SpecialtyIds).HasColumnName("specialtyIds");
        });

        modelBuilder.Entity<Accountant>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Accountant_pkey");

            entity.ToTable("Accountant");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Crc).HasColumnName("crc");
            entity.Property(e => e.Email).HasColumnName("email");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Phone).HasColumnName("phone");
        });

        modelBuilder.Entity<AcsGoal>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AcsGoal_pkey");

            entity.ToTable("AcsGoal");

            entity.HasIndex(e => new { e.AgentId, e.Month }, "AcsGoal_agentId_month_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgentId).HasColumnName("agentId");
            entity.Property(e => e.Desnutricao).HasColumnName("desnutricao");
            entity.Property(e => e.Diabeticos).HasColumnName("diabeticos");
            entity.Property(e => e.Families).HasColumnName("families");
            entity.Property(e => e.Gestantes).HasColumnName("gestantes");
            entity.Property(e => e.Hanseniase).HasColumnName("hanseniase");
            entity.Property(e => e.Hipertensos).HasColumnName("hipertensos");
            entity.Property(e => e.Members).HasColumnName("members");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.Tuberculose).HasColumnName("tuberculose");
        });

        modelBuilder.Entity<AddressHistory>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AddressHistory_pkey");

            entity.ToTable("AddressHistory");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Snapshot).HasColumnName("snapshot");

            entity.HasOne(d => d.Patient).WithMany(p => p.AddressHistories)
                .HasForeignKey(d => d.PatientId)
                .HasConstraintName("AddressHistory_patientId_fkey");
        });

        modelBuilder.Entity<AedesSample>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AedesSample_pkey");

            entity.ToTable("AedesSample");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AnalyzedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("analyzedAt");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.InspectionId).HasColumnName("inspectionId");
            entity.Property(e => e.Result).HasColumnName("result");
            entity.Property(e => e.Species).HasColumnName("species");
            entity.Property(e => e.Stage).HasColumnName("stage");
        });

        modelBuilder.Entity<AgePriorityRule>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AgePriorityRule_pkey");

            entity.ToTable("AgePriorityRule");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Label).HasColumnName("label");
            entity.Property(e => e.MaxAge).HasColumnName("maxAge");
            entity.Property(e => e.MinAge).HasColumnName("minAge");
            entity.Property(e => e.Priority)
                .HasDefaultValue(2)
                .HasColumnName("priority");
        });

        modelBuilder.Entity<AgendaBlock>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AgendaBlock_pkey");

            entity.ToTable("AgendaBlock");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgendaId).HasColumnName("agendaId");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.DateFrom)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("dateFrom");
            entity.Property(e => e.DateTo)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("dateTo");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Reason).HasColumnName("reason");
            entity.Property(e => e.TimeFrom).HasColumnName("timeFrom");
            entity.Property(e => e.TimeTo).HasColumnName("timeTo");
            entity.Property(e => e.UnitId).HasColumnName("unitId");

            entity.HasOne(d => d.Agenda).WithMany(p => p.AgendaBlocks)
                .HasForeignKey(d => d.AgendaId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("AgendaBlock_agendaId_fkey");
        });

        modelBuilder.Entity<AgendaReserve>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AgendaReserve_pkey");

            entity.ToTable("AgendaReserve");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgendaId).HasColumnName("agendaId");
            entity.Property(e => e.ReasonId).HasColumnName("reasonId");
            entity.Property(e => e.Roles).HasColumnName("roles");
            entity.Property(e => e.Time).HasColumnName("time");

            entity.HasOne(d => d.Agenda).WithMany(p => p.AgendaReserves)
                .HasForeignKey(d => d.AgendaId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("AgendaReserve_agendaId_fkey");

            entity.HasOne(d => d.Reason).WithMany(p => p.AgendaReserves)
                .HasForeignKey(d => d.ReasonId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("AgendaReserve_reasonId_fkey");
        });

        modelBuilder.Entity<Agendum>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Agenda_pkey");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AllowEncaixe)
                .HasDefaultValue(true)
                .HasColumnName("allowEncaixe");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.EncaixeLimit).HasColumnName("encaixeLimit");
            entity.Property(e => e.EncaixeLimited).HasColumnName("encaixeLimited");
            entity.Property(e => e.IgnoreHoliday).HasColumnName("ignoreHoliday");
            entity.Property(e => e.InternalOnly).HasColumnName("internalOnly");
            entity.Property(e => e.IntervalMin)
                .HasDefaultValue(20)
                .HasColumnName("intervalMin");
            entity.Property(e => e.MaxAge).HasColumnName("maxAge");
            entity.Property(e => e.MaxDaysAhead).HasColumnName("maxDaysAhead");
            entity.Property(e => e.MinAge).HasColumnName("minAge");
            entity.Property(e => e.Obs).HasColumnName("obs");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Reserved).HasColumnName("reserved");
            entity.Property(e => e.RestrictOrigin).HasColumnName("restrictOrigin");
            entity.Property(e => e.RestrictRoles).HasColumnName("restrictRoles");
            entity.Property(e => e.Room).HasColumnName("room");
            entity.Property(e => e.RoomId).HasColumnName("roomId");
            entity.Property(e => e.SlotType)
                .HasDefaultValueSql("'CONSULTA'::text")
                .HasColumnName("slotType");
            entity.Property(e => e.Slots)
                .HasDefaultValue(12)
                .HasColumnName("slots");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.StartTime).HasColumnName("startTime");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ATIVA'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnitId).HasColumnName("unitId");

            entity.HasOne(d => d.Professional).WithMany(p => p.Agenda)
                .HasForeignKey(d => d.ProfessionalId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("Agenda_professionalId_fkey");

            entity.HasOne(d => d.Specialty).WithMany(p => p.Agenda)
                .HasForeignKey(d => d.SpecialtyId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("Agenda_specialtyId_fkey");
        });

        modelBuilder.Entity<Agreement>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Agreement_pkey");

            entity.ToTable("Agreement");

            entity.HasIndex(e => e.Name, "Agreement_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<AgreementProcedure>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AgreementProcedure_pkey");

            entity.ToTable("AgreementProcedure");

            entity.HasIndex(e => new { e.AgreementId, e.ProcedureCode }, "AgreementProcedure_agreementId_procedureCode_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgreementId).HasColumnName("agreementId");
            entity.Property(e => e.IsDefault).HasColumnName("isDefault");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.Value).HasColumnName("value");

            entity.HasOne(d => d.Agreement).WithMany(p => p.AgreementProcedures)
                .HasForeignKey(d => d.AgreementId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("AgreementProcedure_agreementId_fkey");
        });

        modelBuilder.Entity<AgreementQuotum>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AgreementQuota_pkey");

            entity.HasIndex(e => new { e.AgreementId, e.Month }, "AgreementQuota_agreementId_month_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgreementId).HasColumnName("agreementId");
            entity.Property(e => e.LimitQty).HasColumnName("limitQty");
            entity.Property(e => e.LimitValue).HasColumnName("limitValue");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.UsedQty).HasColumnName("usedQty");
            entity.Property(e => e.UsedValue).HasColumnName("usedValue");
        });

        modelBuilder.Entity<AmbInactivity>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AmbInactivity_pkey");

            entity.ToTable("AmbInactivity");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AmbulanceId).HasColumnName("ambulanceId");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.EndedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("endedAt");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.StartedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("startedAt");
        });

        modelBuilder.Entity<AmbRegulation>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AmbRegulation_pkey");

            entity.ToTable("AmbRegulation");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Details).HasColumnName("details");
            entity.Property(e => e.EndedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("endedAt");
            entity.Property(e => e.PainScale).HasColumnName("painScale");
            entity.Property(e => e.Procedures).HasColumnName("procedures");
            entity.Property(e => e.Professional).HasColumnName("professional");
            entity.Property(e => e.RequestId).HasColumnName("requestId");
            entity.Property(e => e.RiskClass).HasColumnName("riskClass");
            entity.Property(e => e.StartedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("startedAt");
        });

        modelBuilder.Entity<AmbRequest>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AmbRequest_pkey");

            entity.ToTable("AmbRequest");

            entity.HasIndex(e => e.Number, "AmbRequest_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Address).HasColumnName("address");
            entity.Property(e => e.Belongings).HasColumnName("belongings");
            entity.Property(e => e.City).HasColumnName("city");
            entity.Property(e => e.CloseNote).HasColumnName("closeNote");
            entity.Property(e => e.CloseType).HasColumnName("closeType");
            entity.Property(e => e.ClosedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("closedAt");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.OccurredAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("occurredAt");
            entity.Property(e => e.OpenedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("openedAt");
            entity.Property(e => e.Origin).HasColumnName("origin");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.PatientName).HasColumnName("patientName");
            entity.Property(e => e.Reason).HasColumnName("reason");
            entity.Property(e => e.RequesterName).HasColumnName("requesterName");
            entity.Property(e => e.RequesterPhone).HasColumnName("requesterPhone");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'PENDENTE'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<AmbStep>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AmbStep_pkey");

            entity.ToTable("AmbStep");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AmbulanceId).HasColumnName("ambulanceId");
            entity.Property(e => e.DestUnitId).HasColumnName("destUnitId");
            entity.Property(e => e.Detail).HasColumnName("detail");
            entity.Property(e => e.EndedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("endedAt");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Procedure).HasColumnName("procedure");
            entity.Property(e => e.Professional).HasColumnName("professional");
            entity.Property(e => e.RequestId).HasColumnName("requestId");
            entity.Property(e => e.Situation).HasColumnName("situation");
            entity.Property(e => e.Specialty).HasColumnName("specialty");
            entity.Property(e => e.StartedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("startedAt");
            entity.Property(e => e.Supports).HasColumnName("supports");
        });

        modelBuilder.Entity<Ambulance>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Ambulance_pkey");

            entity.ToTable("Ambulance");

            entity.HasIndex(e => e.Prefix, "Ambulance_prefix_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Plate).HasColumnName("plate");
            entity.Property(e => e.Prefix).HasColumnName("prefix");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'DISPONIVEL'::text")
                .HasColumnName("status");
            entity.Property(e => e.Team).HasColumnName("team");
            entity.Property(e => e.Type).HasColumnName("type");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<AnimalAggression>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AnimalAggression_pkey");

            entity.ToTable("AnimalAggression");

            entity.HasIndex(e => e.Number, "AnimalAggression_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AnimalDesc).HasColumnName("animalDesc");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.Owner).HasColumnName("owner");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Place).HasColumnName("place");
            entity.Property(e => e.Species).HasColumnName("species");
            entity.Property(e => e.VictimName).HasColumnName("victimName");
        });

        modelBuilder.Entity<ApacAudit>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacAudit_pkey");

            entity.ToTable("ApacAudit");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Auditor).HasColumnName("auditor");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.LaudoId).HasColumnName("laudoId");
            entity.Property(e => e.Notes).HasColumnName("notes");
        });

        modelBuilder.Entity<ApacBilling>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacBilling_pkey");

            entity.ToTable("ApacBilling");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Competence).HasColumnName("competence");
            entity.Property(e => e.LaudoId).HasColumnName("laudoId");
            entity.Property(e => e.ProcedureId).HasColumnName("procedureId");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.Specialty).HasColumnName("specialty");
        });

        modelBuilder.Entity<ApacCompat>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacCompat_pkey");

            entity.ToTable("ApacCompat");

            entity.HasIndex(e => new { e.MainId, e.SecondaryId }, "ApacCompat_mainId_secondaryId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.MainId).HasColumnName("mainId");
            entity.Property(e => e.SecondaryId).HasColumnName("secondaryId");
        });

        modelBuilder.Entity<ApacLaudo>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacLaudo_pkey");

            entity.ToTable("ApacLaudo");

            entity.HasIndex(e => e.ApacNumber, "ApacLaudo_apacNumber_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ApacNumber).HasColumnName("apacNumber");
            entity.Property(e => e.AuthValidFrom)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("authValidFrom");
            entity.Property(e => e.AuthValidTo)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("authValidTo");
            entity.Property(e => e.AuthorizedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("authorizedAt");
            entity.Property(e => e.AuthorizedBy).HasColumnName("authorizedBy");
            entity.Property(e => e.Ceiling).HasColumnName("ceiling");
            entity.Property(e => e.Cid).HasColumnName("cid");
            entity.Property(e => e.Data)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("data");
            entity.Property(e => e.ExpenseCity).HasColumnName("expenseCity");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.LaudoValidTo)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("laudoValidTo");
            entity.Property(e => e.MainId).HasColumnName("mainId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProviderId).HasColumnName("providerId");
            entity.Property(e => e.RequestedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("requestedAt");
            entity.Property(e => e.Status).HasColumnName("status");
            entity.Property(e => e.Type).HasColumnName("type");
        });

        modelBuilder.Entity<ApacLaudoProc>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacLaudoProc_pkey");

            entity.ToTable("ApacLaudoProc");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LaudoId).HasColumnName("laudoId");
            entity.Property(e => e.ProcedureId).HasColumnName("procedureId");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.Secondary).HasColumnName("secondary");
        });

        modelBuilder.Entity<ApacProcedure>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacProcedure_pkey");

            entity.ToTable("ApacProcedure");

            entity.HasIndex(e => e.Code, "ApacProcedure_code_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Cities)
                .HasDefaultValueSql("''::text")
                .HasColumnName("cities");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Value).HasColumnName("value");
        });

        modelBuilder.Entity<ApacProvider>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacProvider_pkey");

            entity.ToTable("ApacProvider");

            entity.HasIndex(e => e.Cnes, "ApacProvider_cnes_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.City).HasColumnName("city");
            entity.Property(e => e.Cnes).HasColumnName("cnes");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<ApacRange>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacRange_pkey");

            entity.ToTable("ApacRange");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.EndNum).HasColumnName("endNum");
            entity.Property(e => e.NextNum).HasColumnName("nextNum");
            entity.Property(e => e.ProviderId).HasColumnName("providerId");
            entity.Property(e => e.StartNum).HasColumnName("startNum");
        });

        modelBuilder.Entity<ApacStatusDef>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacStatusDef_pkey");

            entity.ToTable("ApacStatusDef");

            entity.HasIndex(e => e.Name, "ApacStatusDef_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'TRAMITE'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Position).HasColumnName("position");
        });

        modelBuilder.Entity<ApacStep>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApacStep_pkey");

            entity.ToTable("ApacStep");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.DoneAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("doneAt");
            entity.Property(e => e.LaudoId).HasColumnName("laudoId");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.Responsible).HasColumnName("responsible");
            entity.Property(e => e.Status).HasColumnName("status");
            entity.Property(e => e.Step).HasColumnName("step");
        });

        modelBuilder.Entity<Appointment>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Appointment_pkey");

            entity.ToTable("Appointment");

            entity.HasIndex(e => e.VoucherCode, "Appointment_voucherCode_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgendaId).HasColumnName("agendaId");
            entity.Property(e => e.AgreementId).HasColumnName("agreementId");
            entity.Property(e => e.AgreementValue).HasColumnName("agreementValue");
            entity.Property(e => e.AuthValidUntil)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("authValidUntil");
            entity.Property(e => e.Auto).HasColumnName("auto");
            entity.Property(e => e.CancelReason).HasColumnName("cancelReason");
            entity.Property(e => e.CancelledAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("cancelledAt");
            entity.Property(e => e.ChargeValue).HasColumnName("chargeValue");
            entity.Property(e => e.Cids).HasColumnName("cids");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.EncaixeAuth)
                .HasDefaultValueSql("'NAO_EXIGIDA'::text")
                .HasColumnName("encaixeAuth");
            entity.Property(e => e.EsusLocal).HasColumnName("esusLocal");
            entity.Property(e => e.GroupId).HasColumnName("groupId");
            entity.Property(e => e.IsEncaixe).HasColumnName("isEncaixe");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'CONSULTA'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.OriginUnitId).HasColumnName("originUnitId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Priority)
                .HasDefaultValue(3)
                .HasColumnName("priority");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.Qty)
                .HasDefaultValue(1)
                .HasColumnName("qty");
            entity.Property(e => e.ReasonId).HasColumnName("reasonId");
            entity.Property(e => e.RequesterId).HasColumnName("requesterId");
            entity.Property(e => e.RiskLevel).HasColumnName("riskLevel");
            entity.Property(e => e.SessionGroupId).HasColumnName("sessionGroupId");
            entity.Property(e => e.SessionNo).HasColumnName("sessionNo");
            entity.Property(e => e.SessionTotal).HasColumnName("sessionTotal");
            entity.Property(e => e.Span)
                .HasDefaultValue(1)
                .HasColumnName("span");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'AGENDADO'::text")
                .HasColumnName("status");
            entity.Property(e => e.SubstitutedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("substitutedAt");
            entity.Property(e => e.SubstitutedPatientId).HasColumnName("substitutedPatientId");
            entity.Property(e => e.TeamId).HasColumnName("teamId");
            entity.Property(e => e.Time).HasColumnName("time");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.UserGroupId).HasColumnName("userGroupId");
            entity.Property(e => e.VoucherCode).HasColumnName("voucherCode");

            entity.HasOne(d => d.Agenda).WithMany(p => p.Appointments)
                .HasForeignKey(d => d.AgendaId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("Appointment_agendaId_fkey");

            entity.HasOne(d => d.Patient).WithMany(p => p.Appointments)
                .HasForeignKey(d => d.PatientId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("Appointment_patientId_fkey");
        });

        modelBuilder.Entity<AppointmentEvent>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AppointmentEvent_pkey");

            entity.ToTable("AppointmentEvent");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AppointmentId).HasColumnName("appointmentId");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Detail).HasColumnName("detail");
            entity.Property(e => e.Kind).HasColumnName("kind");
        });

        modelBuilder.Entity<ApsExportBatch>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApsExportBatch_pkey");

            entity.ToTable("ApsExportBatch");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Competence).HasColumnName("competence");
            entity.Property(e => e.Content).HasColumnName("content");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.FileName).HasColumnName("fileName");
            entity.Property(e => e.Mode).HasColumnName("mode");
            entity.Property(e => e.RecordCount).HasColumnName("recordCount");
            entity.Property(e => e.Scope).HasColumnName("scope");
            entity.Property(e => e.Version)
                .HasDefaultValue(1)
                .HasColumnName("version");
        });

        modelBuilder.Entity<ApsExportedRecord>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ApsExportedRecord_pkey");

            entity.ToTable("ApsExportedRecord");

            entity.HasIndex(e => new { e.BatchId, e.RecordType, e.RecordId }, "ApsExportedRecord_batchId_recordType_recordId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BatchId).HasColumnName("batchId");
            entity.Property(e => e.RecordId).HasColumnName("recordId");
            entity.Property(e => e.RecordType).HasColumnName("recordType");
        });

        modelBuilder.Entity<Area>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Area_pkey");

            entity.ToTable("Area");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.InactiveAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("inactiveAt");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Polygon).HasColumnName("polygon");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<Attachment>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Attachment_pkey");

            entity.ToTable("Attachment");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.DataUrl).HasColumnName("dataUrl");
            entity.Property(e => e.DocType).HasColumnName("docType");
            entity.Property(e => e.Mime).HasColumnName("mime");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Restricted).HasColumnName("restricted");

            entity.HasOne(d => d.Patient).WithMany(p => p.Attachments)
                .HasForeignKey(d => d.PatientId)
                .HasConstraintName("Attachment_patientId_fkey");
        });

        modelBuilder.Entity<AttachmentLink>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AttachmentLink_pkey");

            entity.ToTable("AttachmentLink");

            entity.HasIndex(e => new { e.AttachmentId, e.OwnerType, e.OwnerId }, "AttachmentLink_attachmentId_ownerType_ownerId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.AttachmentId).HasColumnName("attachmentId");
            entity.Property(e => e.OwnerId).HasColumnName("ownerId");
            entity.Property(e => e.OwnerType).HasColumnName("ownerType");
        });

        modelBuilder.Entity<AttachmentRule>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AttachmentRule_pkey");

            entity.ToTable("AttachmentRule");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Cbo).HasColumnName("cbo");
            entity.Property(e => e.DocType).HasColumnName("docType");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.Required)
                .HasDefaultValue(true)
                .HasColumnName("required");
        });

        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AuditLog_pkey");

            entity.ToTable("AuditLog");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Action).HasColumnName("action");
            entity.Property(e => e.After).HasColumnName("after");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.Before).HasColumnName("before");
            entity.Property(e => e.Entity).HasColumnName("entity");
            entity.Property(e => e.EntityId).HasColumnName("entityId");
            entity.Property(e => e.UserId).HasColumnName("userId");
            entity.Property(e => e.UserName).HasColumnName("userName");
        });

        modelBuilder.Entity<AutoSchedRule>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AutoSchedRule_pkey");

            entity.ToTable("AutoSchedRule");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Access)
                .HasDefaultValueSql("'AMBOS'::text")
                .HasColumnName("access");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.DailyLimit).HasColumnName("dailyLimit");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Label).HasColumnName("label");
            entity.Property(e => e.MaxDays).HasColumnName("maxDays");
            entity.Property(e => e.MinDays).HasColumnName("minDays");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
        });

        modelBuilder.Entity<AutoScheduleLog>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("AutoScheduleLog_pkey");

            entity.ToTable("AutoScheduleLog");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.EntryId).HasColumnName("entryId");
            entity.Property(e => e.Message).HasColumnName("message");
            entity.Property(e => e.Ok).HasColumnName("ok");
        });

        modelBuilder.Entity<BillingInvoice>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("BillingInvoice_pkey");

            entity.ToTable("BillingInvoice");

            entity.HasIndex(e => e.Number, "BillingInvoice_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ApprovedBy).HasColumnName("approvedBy");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.Competence).HasColumnName("competence");
            entity.Property(e => e.ContractId).HasColumnName("contractId");
            entity.Property(e => e.Gross).HasColumnName("gross");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'PRESTADOR'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Lines).HasColumnName("lines");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'RASCUNHO'::text")
                .HasColumnName("status");
            entity.Property(e => e.Taxes).HasColumnName("taxes");
            entity.Property(e => e.Total).HasColumnName("total");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<Block>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Block_pkey");

            entity.ToTable("Block");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LocalityId).HasColumnName("localityId");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.Polygon).HasColumnName("polygon");
        });

        modelBuilder.Entity<BlockAssignment>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("BlockAssignment_pkey");

            entity.ToTable("BlockAssignment");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgentId).HasColumnName("agentId");
            entity.Property(e => e.BlockId).HasColumnName("blockId");
            entity.Property(e => e.Since)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("since");
            entity.Property(e => e.Until)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("until");
        });

        modelBuilder.Entity<CancerRequest>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CancerRequest_pkey");

            entity.ToTable("CancerRequest");

            entity.HasIndex(e => e.Number, "CancerRequest_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Anamnese)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("anamnese");
            entity.Property(e => e.CancelReason).HasColumnName("cancelReason");
            entity.Property(e => e.CollectedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("collectedAt");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.OriginUnitId).HasColumnName("originUnitId");
            entity.Property(e => e.ParentId).HasColumnName("parentId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.RequestedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("requestedAt");
            entity.Property(e => e.Specialty).HasColumnName("specialty");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'SOLICITADO'::text")
                .HasColumnName("status");
        });

        modelBuilder.Entity<CancerResult>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CancerResult_pkey");

            entity.ToTable("CancerResult");

            entity.HasIndex(e => e.RequestId, "CancerResult_requestId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Alert).HasColumnName("alert");
            entity.Property(e => e.Category).HasColumnName("category");
            entity.Property(e => e.Data)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("data");
            entity.Property(e => e.Lab).HasColumnName("lab");
            entity.Property(e => e.NextDueAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("nextDueAt");
            entity.Property(e => e.RequestId).HasColumnName("requestId");
            entity.Property(e => e.Responsible).HasColumnName("responsible");
            entity.Property(e => e.ResultedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("resultedAt");
        });

        modelBuilder.Entity<CareTeam>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CareTeam_pkey");

            entity.ToTable("CareTeam");

            entity.HasIndex(e => e.Name, "CareTeam_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<CareTeamMember>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CareTeamMember_pkey");

            entity.ToTable("CareTeamMember");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgreementId).HasColumnName("agreementId");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.TeamId).HasColumnName("teamId");

            entity.HasOne(d => d.Team).WithMany(p => p.CareTeamMembers)
                .HasForeignKey(d => d.TeamId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("CareTeamMember_teamId_fkey");
        });

        modelBuilder.Entity<ClinicalAlert>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ClinicalAlert_pkey");

            entity.ToTable("ClinicalAlert");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.ItemName).HasColumnName("itemName");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Text).HasColumnName("text");
        });

        modelBuilder.Entity<ClinicalRecord>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ClinicalRecord_pkey");

            entity.ToTable("ClinicalRecord");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.ByRole).HasColumnName("byRole");
            entity.Property(e => e.ConfGroup).HasColumnName("confGroup");
            entity.Property(e => e.Confidential).HasColumnName("confidential");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Data).HasColumnName("data");
            entity.Property(e => e.EncounterId).HasColumnName("encounterId");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Offline).HasColumnName("offline");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.RecordedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("recordedAt");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ATIVO'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<Cnae>(entity =>
        {
            entity.HasKey(e => e.Code).HasName("Cnae_pkey");

            entity.ToTable("Cnae");

            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.Fee).HasColumnName("fee");
            entity.Property(e => e.NeedsTechnical).HasColumnName("needsTechnical");
            entity.Property(e => e.Pharmacy).HasColumnName("pharmacy");
        });

        modelBuilder.Entity<CnesImport>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CnesImport_pkey");

            entity.ToTable("CnesImport");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Errors).HasColumnName("errors");
            entity.Property(e => e.Summary).HasColumnName("summary");
        });

        modelBuilder.Entity<Complaint>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Complaint_pkey");

            entity.ToTable("Complaint");

            entity.HasIndex(e => e.Number, "Complaint_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Address).HasColumnName("address");
            entity.Property(e => e.AssignedAgentId).HasColumnName("assignedAgentId");
            entity.Property(e => e.CitizenName).HasColumnName("citizenName");
            entity.Property(e => e.Complainant).HasColumnName("complainant");
            entity.Property(e => e.Data)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("data");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.Domain).HasColumnName("domain");
            entity.Property(e => e.EstablishmentId).HasColumnName("establishmentId");
            entity.Property(e => e.Lat).HasColumnName("lat");
            entity.Property(e => e.Lng).HasColumnName("lng");
            entity.Property(e => e.MotiveId).HasColumnName("motiveId");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.PropertyId).HasColumnName("propertyId");
            entity.Property(e => e.ReceivedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("receivedAt");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ABERTA'::text")
                .HasColumnName("status");
        });

        modelBuilder.Entity<ComplaintFollowUp>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ComplaintFollowUp_pkey");

            entity.ToTable("ComplaintFollowUp");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.ComplaintId).HasColumnName("complaintId");
            entity.Property(e => e.Text).HasColumnName("text");
        });

        modelBuilder.Entity<Contract>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Contract_pkey");

            entity.ToTable("Contract");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Cnpj).HasColumnName("cnpj");
            entity.Property(e => e.Covenant).HasColumnName("covenant");
            entity.Property(e => e.FundSource).HasColumnName("fundSource");
            entity.Property(e => e.LimitQty).HasColumnName("limitQty");
            entity.Property(e => e.LimitValue).HasColumnName("limitValue");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.Provider).HasColumnName("provider");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'VIGENTE'::text")
                .HasColumnName("status");
            entity.Property(e => e.UsedQty).HasColumnName("usedQty");
            entity.Property(e => e.UsedValue).HasColumnName("usedValue");
            entity.Property(e => e.ValidUntil)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("validUntil");
        });

        modelBuilder.Entity<ContractAddendum>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ContractAddendum_pkey");

            entity.ToTable("ContractAddendum");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AddQty).HasColumnName("addQty");
            entity.Property(e => e.AddValue).HasColumnName("addValue");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.ContractId).HasColumnName("contractId");
            entity.Property(e => e.NewValidUntil)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("newValidUntil");
            entity.Property(e => e.Note).HasColumnName("note");
        });

        modelBuilder.Entity<ContractItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ContractItem_pkey");

            entity.ToTable("ContractItem");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.ContractId).HasColumnName("contractId");
            entity.Property(e => e.LimitQty).HasColumnName("limitQty");
            entity.Property(e => e.Value).HasColumnName("value");
        });

        modelBuilder.Entity<ContractTax>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ContractTax_pkey");

            entity.ToTable("ContractTax");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ContractId).HasColumnName("contractId");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Pct).HasColumnName("pct");
        });

        modelBuilder.Entity<ContractUsage>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ContractUsage_pkey");

            entity.ToTable("ContractUsage");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Competence).HasColumnName("competence");
            entity.Property(e => e.Complement).HasColumnName("complement");
            entity.Property(e => e.ContractId).HasColumnName("contractId");
            entity.Property(e => e.Performed)
                .HasDefaultValue(true)
                .HasColumnName("performed");
            entity.Property(e => e.Professional).HasColumnName("professional");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.Source)
                .HasDefaultValueSql("'SISTEMA'::text")
                .HasColumnName("source");
            entity.Property(e => e.Specialty).HasColumnName("specialty");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.Value).HasColumnName("value");
        });

        modelBuilder.Entity<CostCenter>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CostCenter_pkey");

            entity.ToTable("CostCenter");

            entity.HasIndex(e => e.Code, "CostCenter_code_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<CovidDaily>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CovidDaily_pkey");

            entity.ToTable("CovidDaily");

            entity.HasIndex(e => new { e.NotificationId, e.Date }, "CovidDaily_notificationId_date_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Date).HasColumnName("date");
            entity.Property(e => e.NotificationId).HasColumnName("notificationId");
            entity.Property(e => e.Sat).HasColumnName("sat");
            entity.Property(e => e.Severity).HasColumnName("severity");
            entity.Property(e => e.Symptoms).HasColumnName("symptoms");
            entity.Property(e => e.Temp).HasColumnName("temp");
            entity.Property(e => e.ViaApp).HasColumnName("viaApp");
        });

        modelBuilder.Entity<CustomField>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CustomField_pkey");

            entity.ToTable("CustomField");

            entity.HasIndex(e => new { e.Entity, e.Key }, "CustomField_entity_key_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Entity).HasColumnName("entity");
            entity.Property(e => e.Key).HasColumnName("key");
            entity.Property(e => e.Label).HasColumnName("label");
            entity.Property(e => e.Options).HasColumnName("options");
            entity.Property(e => e.Required).HasColumnName("required");
            entity.Property(e => e.Type)
                .HasDefaultValueSql("'TEXT'::text")
                .HasColumnName("type");
        });

        modelBuilder.Entity<CustomValue>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("CustomValue_pkey");

            entity.ToTable("CustomValue");

            entity.HasIndex(e => new { e.FieldId, e.EntityId }, "CustomValue_fieldId_entityId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.EntityId).HasColumnName("entityId");
            entity.Property(e => e.FieldId).HasColumnName("fieldId");
            entity.Property(e => e.Value).HasColumnName("value");
        });

        modelBuilder.Entity<Cycle>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Cycle_pkey");

            entity.ToTable("Cycle");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Activity).HasColumnName("activity");
            entity.Property(e => e.FromDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("fromDate");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.ToDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("toDate");
        });

        modelBuilder.Entity<DailyDose>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("DailyDose_pkey");

            entity.ToTable("DailyDose");

            entity.HasIndex(e => new { e.PatientId, e.ItemId }, "DailyDose_patientId_itemId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.DailyQty).HasColumnName("dailyQty");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
        });

        modelBuilder.Entity<DentalEntry>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("DentalEntry_pkey");

            entity.ToTable("DentalEntry");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Detail).HasColumnName("detail");
            entity.Property(e => e.DoneAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("doneAt");
            entity.Property(e => e.EncounterId).HasColumnName("encounterId");
            entity.Property(e => e.Face).HasColumnName("face");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.PlannedFor)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("plannedFor");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Situation).HasColumnName("situation");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'PROGRAMADO'::text")
                .HasColumnName("status");
            entity.Property(e => e.Tooth).HasColumnName("tooth");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<DentalProcGroup>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("DentalProcGroup_pkey");

            entity.ToTable("DentalProcGroup");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Codes).HasColumnName("codes");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
        });

        modelBuilder.Entity<DentalProcSetting>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("DentalProcSetting_pkey");

            entity.ToTable("DentalProcSetting");

            entity.HasIndex(e => e.Code, "DentalProcSetting_code_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Dentition)
                .HasDefaultValueSql("'AMBAS'::text")
                .HasColumnName("dentition");
            entity.Property(e => e.RequiresFace).HasColumnName("requiresFace");
            entity.Property(e => e.RequiresTooth).HasColumnName("requiresTooth");
        });

        modelBuilder.Entity<Destination>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Destination_pkey");

            entity.ToTable("Destination");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.City).HasColumnName("city");
            entity.Property(e => e.Km).HasColumnName("km");
            entity.Property(e => e.Place).HasColumnName("place");
            entity.Property(e => e.Uf).HasColumnName("uf");
        });

        modelBuilder.Entity<DrugInteraction>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("DrugInteraction_pkey");

            entity.ToTable("DrugInteraction");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.A).HasColumnName("a");
            entity.Property(e => e.B).HasColumnName("b");
            entity.Property(e => e.Severity)
                .HasDefaultValueSql("'MODERADA'::text")
                .HasColumnName("severity");
            entity.Property(e => e.Text).HasColumnName("text");
        });

        modelBuilder.Entity<Dwelling>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Dwelling_pkey");

            entity.ToTable("Dwelling");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Cep).HasColumnName("cep");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.District).HasColumnName("district");
            entity.Property(e => e.Energy)
                .HasDefaultValue(true)
                .HasColumnName("energy");
            entity.Property(e => e.Garbage).HasColumnName("garbage");
            entity.Property(e => e.Housing).HasColumnName("housing");
            entity.Property(e => e.InactiveAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("inactiveAt");
            entity.Property(e => e.InactiveReason).HasColumnName("inactiveReason");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'DOMICILIO'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Lat).HasColumnName("lat");
            entity.Property(e => e.Lng).HasColumnName("lng");
            entity.Property(e => e.MicroareaId).HasColumnName("microareaId");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.Rooms).HasColumnName("rooms");
            entity.Property(e => e.Sewage).HasColumnName("sewage");
            entity.Property(e => e.Street).HasColumnName("street");
            entity.Property(e => e.Water).HasColumnName("water");
        });

        modelBuilder.Entity<Employee>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Employee_pkey");

            entity.ToTable("Employee");

            entity.HasIndex(e => e.Cpf, "Employee_cpf_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.CnhCategory).HasColumnName("cnhCategory");
            entity.Property(e => e.CnhExpires)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("cnhExpires");
            entity.Property(e => e.CnhNumber).HasColumnName("cnhNumber");
            entity.Property(e => e.Cpf).HasColumnName("cpf");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Rg).HasColumnName("rg");
            entity.Property(e => e.Role)
                .HasDefaultValueSql("'MOTORISTA'::text")
                .HasColumnName("role");
        });

        modelBuilder.Entity<Encounter>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Encounter_pkey");

            entity.ToTable("Encounter");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AppointmentId).HasColumnName("appointmentId");
            entity.Property(e => e.ArrivedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("arrivedAt");
            entity.Property(e => e.Assessment).HasColumnName("assessment");
            entity.Property(e => e.Ciap).HasColumnName("ciap");
            entity.Property(e => e.Cid).HasColumnName("cid");
            entity.Property(e => e.Complaint).HasColumnName("complaint");
            entity.Property(e => e.ConfGroup).HasColumnName("confGroup");
            entity.Property(e => e.Confidential).HasColumnName("confidential");
            entity.Property(e => e.EndedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("endedAt");
            entity.Property(e => e.Hypothesis).HasColumnName("hypothesis");
            entity.Property(e => e.NursingCare).HasColumnName("nursingCare");
            entity.Property(e => e.Objective).HasColumnName("objective");
            entity.Property(e => e.Offline).HasColumnName("offline");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Plan).HasColumnName("plan");
            entity.Property(e => e.Preventive).HasColumnName("preventive");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.ProfessionalName).HasColumnName("professionalName");
            entity.Property(e => e.Prognosis).HasColumnName("prognosis");
            entity.Property(e => e.RiskLevel).HasColumnName("riskLevel");
            entity.Property(e => e.Sector).HasColumnName("sector");
            entity.Property(e => e.StartedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("startedAt");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'AGUARDANDO'::text")
                .HasColumnName("status");
            entity.Property(e => e.Subjective).HasColumnName("subjective");
            entity.Property(e => e.TriagedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("triagedAt");
            entity.Property(e => e.Type)
                .HasDefaultValueSql("'CONSULTA'::text")
                .HasColumnName("type");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.Vitals).HasColumnName("vitals");

            entity.HasOne(d => d.Patient).WithMany(p => p.Encounters)
                .HasForeignKey(d => d.PatientId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("Encounter_patientId_fkey");
        });

        modelBuilder.Entity<EncounterProcedure>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("EncounterProcedure_pkey");

            entity.ToTable("EncounterProcedure");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.EncounterId).HasColumnName("encounterId");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Qty)
                .HasDefaultValue(1)
                .HasColumnName("qty");
            entity.Property(e => e.Sector).HasColumnName("sector");
            entity.Property(e => e.Simple).HasColumnName("simple");
            entity.Property(e => e.UnitId).HasColumnName("unitId");

            entity.HasOne(d => d.Encounter).WithMany(p => p.EncounterProcedures)
                .HasForeignKey(d => d.EncounterId)
                .HasConstraintName("EncounterProcedure_encounterId_fkey");
        });

        modelBuilder.Entity<EpiGroup>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("EpiGroup_pkey");

            entity.ToTable("EpiGroup");

            entity.HasIndex(e => e.Name, "EpiGroup_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Cids).HasColumnName("cids");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<EstabDocument>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("EstabDocument_pkey");

            entity.ToTable("EstabDocument");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.DataUrl).HasColumnName("dataUrl");
            entity.Property(e => e.EstablishmentId).HasColumnName("establishmentId");
            entity.Property(e => e.Mime).HasColumnName("mime");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<Establishment>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Establishment_pkey");

            entity.ToTable("Establishment");

            entity.HasIndex(e => e.Cnpj, "Establishment_cnpj_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AccountantId).HasColumnName("accountantId");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Activities).HasColumnName("activities");
            entity.Property(e => e.City).HasColumnName("city");
            entity.Property(e => e.Cnae).HasColumnName("cnae");
            entity.Property(e => e.Cnpj).HasColumnName("cnpj");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.District).HasColumnName("district");
            entity.Property(e => e.Exempt).HasColumnName("exempt");
            entity.Property(e => e.ExemptReason).HasColumnName("exemptReason");
            entity.Property(e => e.Lat).HasColumnName("lat");
            entity.Property(e => e.Lng).HasColumnName("lng");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.OpenedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("openedAt");
            entity.Property(e => e.RespCpf).HasColumnName("respCpf");
            entity.Property(e => e.RespName).HasColumnName("respName");
            entity.Property(e => e.RespPhone).HasColumnName("respPhone");
            entity.Property(e => e.Street).HasColumnName("street");
            entity.Property(e => e.TechCouncil).HasColumnName("techCouncil");
            entity.Property(e => e.TechName).HasColumnName("techName");
        });

        modelBuilder.Entity<ExamComposition>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ExamComposition_pkey");

            entity.ToTable("ExamComposition");

            entity.HasIndex(e => e.Name, "ExamComposition_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Items).HasColumnName("items");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<ExamRequest>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ExamRequest_pkey");

            entity.ToTable("ExamRequest");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.EncounterId).HasColumnName("encounterId");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'SOLICITADO'::text")
                .HasColumnName("status");

            entity.HasOne(d => d.Encounter).WithMany(p => p.ExamRequests)
                .HasForeignKey(d => d.EncounterId)
                .HasConstraintName("ExamRequest_encounterId_fkey");
        });

        modelBuilder.Entity<ExpenseType>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ExpenseType_pkey");

            entity.ToTable("ExpenseType");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.GroupName)
                .HasDefaultValueSql("'Outras'::text")
                .HasColumnName("groupName");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'DESPESA'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.UnitValue).HasColumnName("unitValue");
        });

        modelBuilder.Entity<ExportLog>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ExportLog_pkey");

            entity.ToTable("ExportLog");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Competence).HasColumnName("competence");
            entity.Property(e => e.Count).HasColumnName("count");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Scope).HasColumnName("scope");
        });

        modelBuilder.Entity<Family>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Family_pkey");

            entity.ToTable("Family");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.DwellingId).HasColumnName("dwellingId");
            entity.Property(e => e.ResponsibleId).HasColumnName("responsibleId");
        });

        modelBuilder.Entity<FamilyEvent>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FamilyEvent_pkey");

            entity.ToTable("FamilyEvent");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Detail).HasColumnName("detail");
            entity.Property(e => e.DwellingId).HasColumnName("dwellingId");
            entity.Property(e => e.FamilyId).HasColumnName("familyId");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
        });

        modelBuilder.Entity<FamilyMember>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FamilyMember_pkey");

            entity.ToTable("FamilyMember");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.FamilyId).HasColumnName("familyId");
            entity.Property(e => e.Kinship)
                .HasDefaultValueSql("'OUTRO'::text")
                .HasColumnName("kinship");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Since)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("since");
            entity.Property(e => e.Until)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("until");
        });

        modelBuilder.Entity<FamilyRisk>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FamilyRisk_pkey");

            entity.ToTable("FamilyRisk");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.FamilyId).HasColumnName("familyId");
            entity.Property(e => e.Items).HasColumnName("items");
            entity.Property(e => e.RiskClass).HasColumnName("riskClass");
            entity.Property(e => e.Score).HasColumnName("score");
        });

        modelBuilder.Entity<FleetVehicle>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FleetVehicle_pkey");

            entity.ToTable("FleetVehicle");

            entity.HasIndex(e => e.Chassis, "FleetVehicle_chassis_key").IsUnique();

            entity.HasIndex(e => e.Plate, "FleetVehicle_plate_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Brand).HasColumnName("brand");
            entity.Property(e => e.Capacity).HasColumnName("capacity");
            entity.Property(e => e.Chassis).HasColumnName("chassis");
            entity.Property(e => e.Model).HasColumnName("model");
            entity.Property(e => e.Plate).HasColumnName("plate");
            entity.Property(e => e.RequiredCnh).HasColumnName("requiredCnh");
            entity.Property(e => e.SeatMap).HasColumnName("seatMap");
        });

        modelBuilder.Entity<FoodMarker>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FoodMarker_pkey");

            entity.ToTable("FoodMarker");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Answers).HasColumnName("answers");
            entity.Property(e => e.Band).HasColumnName("band");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
        });

        modelBuilder.Entity<Form>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Form_pkey");

            entity.ToTable("Form");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<FormQuestion>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FormQuestion_pkey");

            entity.ToTable("FormQuestion");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.FormId).HasColumnName("formId");
            entity.Property(e => e.Options).HasColumnName("options");
            entity.Property(e => e.Order).HasColumnName("order");
            entity.Property(e => e.Required).HasColumnName("required");
            entity.Property(e => e.Text).HasColumnName("text");
            entity.Property(e => e.Type)
                .HasDefaultValueSql("'TEXT'::text")
                .HasColumnName("type");
        });

        modelBuilder.Entity<FormResponse>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FormResponse_pkey");

            entity.ToTable("FormResponse");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Answers).HasColumnName("answers");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.FormId).HasColumnName("formId");
            entity.Property(e => e.Subject).HasColumnName("subject");
        });

        modelBuilder.Entity<FpoPlan>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FpoPlan_pkey");

            entity.ToTable("FpoPlan");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Complexity)
                .HasDefaultValueSql("'AB'::text")
                .HasColumnName("complexity");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.Value).HasColumnName("value");
            entity.Property(e => e.Year).HasColumnName("year");
        });

        modelBuilder.Entity<FuelEntry>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("FuelEntry_pkey");

            entity.ToTable("FuelEntry");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.DriverId).HasColumnName("driverId");
            entity.Property(e => e.FuelType)
                .HasDefaultValueSql("'DIESEL'::text")
                .HasColumnName("fuelType");
            entity.Property(e => e.Km).HasColumnName("km");
            entity.Property(e => e.Liters).HasColumnName("liters");
            entity.Property(e => e.RouteId).HasColumnName("routeId");
            entity.Property(e => e.Value).HasColumnName("value");
            entity.Property(e => e.VehicleId).HasColumnName("vehicleId");
        });

        modelBuilder.Entity<Habitese>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Habitese_pkey");

            entity.ToTable("Habitese");

            entity.HasIndex(e => e.Number, "Habitese_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Address).HasColumnName("address");
            entity.Property(e => e.Fee).HasColumnName("fee");
            entity.Property(e => e.IssuedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("issuedAt");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.Owner).HasColumnName("owner");
            entity.Property(e => e.Units).HasColumnName("units");
        });

        modelBuilder.Entity<HealthGoal>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("HealthGoal_pkey");

            entity.ToTable("HealthGoal");

            entity.HasIndex(e => new { e.PatientId, e.Indicator }, "HealthGoal_patientId_indicator_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Indicator).HasColumnName("indicator");
            entity.Property(e => e.Max).HasColumnName("max");
            entity.Property(e => e.Min).HasColumnName("min");
            entity.Property(e => e.Note).HasColumnName("note");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Target).HasColumnName("target");
        });

        modelBuilder.Entity<Holiday>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Holiday_pkey");

            entity.ToTable("Holiday");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Day).HasColumnName("day");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.ExceptUnits).HasColumnName("exceptUnits");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.Scope)
                .HasDefaultValueSql("'AMBOS'::text")
                .HasColumnName("scope");
        });

        modelBuilder.Entity<HomeVisit>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("HomeVisit_pkey");

            entity.ToTable("HomeVisit");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgentId).HasColumnName("agentId");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Device)
                .HasDefaultValueSql("'WEB'::text")
                .HasColumnName("device");
            entity.Property(e => e.DwellingId).HasColumnName("dwellingId");
            entity.Property(e => e.FamilyId).HasColumnName("familyId");
            entity.Property(e => e.Guidance).HasColumnName("guidance");
            entity.Property(e => e.Lat).HasColumnName("lat");
            entity.Property(e => e.Lng).HasColumnName("lng");
            entity.Property(e => e.Measures).HasColumnName("measures");
            entity.Property(e => e.Outcome).HasColumnName("outcome");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Reasons).HasColumnName("reasons");
            entity.Property(e => e.Shift).HasColumnName("shift");
        });

        modelBuilder.Entity<IndicatorEntry>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("IndicatorEntry_pkey");

            entity.ToTable("IndicatorEntry");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.IndicatorId).HasColumnName("indicatorId");
            entity.Property(e => e.Period).HasColumnName("period");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Value).HasColumnName("value");

            entity.HasOne(d => d.Indicator).WithMany(p => p.IndicatorEntries)
                .HasForeignKey(d => d.IndicatorId)
                .HasConstraintName("IndicatorEntry_indicatorId_fkey");
        });

        modelBuilder.Entity<Inspection>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Inspection_pkey");

            entity.ToTable("Inspection");

            entity.HasIndex(e => e.ClientId, "Inspection_clientId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgentId).HasColumnName("agentId");
            entity.Property(e => e.ClientId).HasColumnName("clientId");
            entity.Property(e => e.CycleId).HasColumnName("cycleId");
            entity.Property(e => e.Data)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("data");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Focus).HasColumnName("focus");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'AEDES'::text")
                .HasColumnName("kind");
            entity.Property(e => e.LarvicideG).HasColumnName("larvicideG");
            entity.Property(e => e.MotiveId).HasColumnName("motiveId");
            entity.Property(e => e.PlanId).HasColumnName("planId");
            entity.Property(e => e.PropertyId).HasColumnName("propertyId");
            entity.Property(e => e.QrScanned).HasColumnName("qrScanned");
            entity.Property(e => e.Status).HasColumnName("status");
        });

        modelBuilder.Entity<InspectionPhoto>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("InspectionPhoto_pkey");

            entity.ToTable("InspectionPhoto");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Caption).HasColumnName("caption");
            entity.Property(e => e.DataUrl).HasColumnName("dataUrl");
            entity.Property(e => e.InspectionId).HasColumnName("inspectionId");
            entity.Property(e => e.Lat).HasColumnName("lat");
            entity.Property(e => e.Lng).HasColumnName("lng");
            entity.Property(e => e.Mime).HasColumnName("mime");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.TakenAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("takenAt");
        });

        modelBuilder.Entity<InvoicePayment>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("InvoicePayment_pkey");

            entity.ToTable("InvoicePayment");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Amount).HasColumnName("amount");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.InvoiceId).HasColumnName("invoiceId");
            entity.Property(e => e.Note).HasColumnName("note");

            entity.HasOne(d => d.Invoice).WithMany(p => p.InvoicePayments)
                .HasForeignKey(d => d.InvoiceId)
                .HasConstraintName("InvoicePayment_invoiceId_fkey");
        });

        modelBuilder.Entity<Item>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Item_pkey");

            entity.ToTable("Item");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ActiveIngredient).HasColumnName("activeIngredient");
            entity.Property(e => e.Antimicrobial).HasColumnName("antimicrobial");
            entity.Property(e => e.Controlled).HasColumnName("controlled");
            entity.Property(e => e.GroupName).HasColumnName("groupName");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'MEDICAMENTO'::text")
                .HasColumnName("kind");
            entity.Property(e => e.List344).HasColumnName("list344");
            entity.Property(e => e.ManufacturerId).HasColumnName("manufacturerId");
            entity.Property(e => e.MinStock)
                .HasDefaultValue(10)
                .HasColumnName("minStock");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.UnitMeasure)
                .HasDefaultValueSql("'UN'::text")
                .HasColumnName("unitMeasure");
        });

        modelBuilder.Entity<Kit>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Kit_pkey");

            entity.ToTable("Kit");

            entity.HasIndex(e => e.Name, "Kit_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<KitLine>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("KitLine_pkey");

            entity.ToTable("KitLine");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.KitId).HasColumnName("kitId");
            entity.Property(e => e.Qty).HasColumnName("qty");

            entity.HasOne(d => d.Kit).WithMany(p => p.KitLines)
                .HasForeignKey(d => d.KitId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("KitLine_kitId_fkey");
        });

        modelBuilder.Entity<LabSample>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("LabSample_pkey");

            entity.ToTable("LabSample");

            entity.HasIndex(e => e.Number, "LabSample_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Alert).HasColumnName("alert");
            entity.Property(e => e.Analyses).HasColumnName("analyses");
            entity.Property(e => e.CollectedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("collectedAt");
            entity.Property(e => e.Conclusion).HasColumnName("conclusion");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.DeliveredAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("deliveredAt");
            entity.Property(e => e.DeliveredTo).HasColumnName("deliveredTo");
            entity.Property(e => e.EstablishmentId).HasColumnName("establishmentId");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Location).HasColumnName("location");
            entity.Property(e => e.NewCollection).HasColumnName("newCollection");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.OriginUnitId).HasColumnName("originUnitId");
            entity.Property(e => e.Results).HasColumnName("results");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'SOLICITADA'::text")
                .HasColumnName("status");
        });

        modelBuilder.Entity<LimitHistory>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("LimitHistory_pkey");

            entity.ToTable("LimitHistory");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Detail).HasColumnName("detail");
            entity.Property(e => e.Entity).HasColumnName("entity");
            entity.Property(e => e.Ref).HasColumnName("ref");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<LinkedProcedure>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("LinkedProcedure_pkey");

            entity.ToTable("LinkedProcedure");

            entity.HasIndex(e => new { e.MainCode, e.LinkedCode }, "LinkedProcedure_mainCode_linkedCode_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LinkedCode).HasColumnName("linkedCode");
            entity.Property(e => e.MainCode).HasColumnName("mainCode");
        });

        modelBuilder.Entity<Locality>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Locality_pkey");

            entity.ToTable("Locality");

            entity.HasIndex(e => e.Name, "Locality_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<LoginLog>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("LoginLog_pkey");

            entity.ToTable("LoginLog");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.Identifier).HasColumnName("identifier");
            entity.Property(e => e.Ip).HasColumnName("ip");
            entity.Property(e => e.Reason).HasColumnName("reason");
            entity.Property(e => e.Success).HasColumnName("success");
            entity.Property(e => e.UserId).HasColumnName("userId");
        });

        modelBuilder.Entity<Manufacturer>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Manufacturer_pkey");

            entity.ToTable("Manufacturer");

            entity.HasIndex(e => e.Name, "Manufacturer_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Cnpj).HasColumnName("cnpj");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<Message>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Message_pkey");

            entity.ToTable("Message");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.Body).HasColumnName("body");
            entity.Property(e => e.DeletedByTo).HasColumnName("deletedByTo");
            entity.Property(e => e.FromId).HasColumnName("fromId");
            entity.Property(e => e.FromName).HasColumnName("fromName");
            entity.Property(e => e.ReadAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("readAt");
            entity.Property(e => e.Subject).HasColumnName("subject");
            entity.Property(e => e.ToId).HasColumnName("toId");
        });

        modelBuilder.Entity<Microarea>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Microarea_pkey");

            entity.ToTable("Microarea");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.AreaId).HasColumnName("areaId");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.InactiveAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("inactiveAt");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<MicroareaMember>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("MicroareaMember_pkey");

            entity.ToTable("MicroareaMember");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.MicroareaId).HasColumnName("microareaId");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Role)
                .HasDefaultValueSql("'ACS'::text")
                .HasColumnName("role");
            entity.Property(e => e.Since)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("since");
            entity.Property(e => e.Until)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("until");
        });

        modelBuilder.Entity<ModuleRecord>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ModuleRecord_pkey");

            entity.ToTable("ModuleRecord");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.Data).HasColumnName("data");
            entity.Property(e => e.Module).HasColumnName("module");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ABERTO'::text")
                .HasColumnName("status");
            entity.Property(e => e.Title).HasColumnName("title");
        });

        modelBuilder.Entity<MsgLog>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("MsgLog_pkey");

            entity.ToTable("MsgLog");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AppointmentId).HasColumnName("appointmentId");
            entity.Property(e => e.Body).HasColumnName("body");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Channel).HasColumnName("channel");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Direction)
                .HasDefaultValueSql("'OUT'::text")
                .HasColumnName("direction");
            entity.Property(e => e.Error).HasColumnName("error");
            entity.Property(e => e.ExternalId).HasColumnName("externalId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProviderId).HasColumnName("providerId");
            entity.Property(e => e.Recipient).HasColumnName("recipient");
            entity.Property(e => e.ReplyAction).HasColumnName("replyAction");
            entity.Property(e => e.ScheduledFor)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("scheduledFor");
            entity.Property(e => e.SentAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("sentAt");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'AGENDADA'::text")
                .HasColumnName("status");
            entity.Property(e => e.Subject).HasColumnName("subject");
            entity.Property(e => e.Trigger).HasColumnName("trigger");
        });

        modelBuilder.Entity<MsgProvider>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("MsgProvider_pkey");

            entity.ToTable("MsgProvider");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Channel).HasColumnName("channel");
            entity.Property(e => e.Config)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("config");
            entity.Property(e => e.Driver).HasColumnName("driver");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Priority)
                .HasDefaultValue(1)
                .HasColumnName("priority");
        });

        modelBuilder.Entity<MsgRecipient>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("MsgRecipient_pkey");

            entity.ToTable("MsgRecipient");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Address).HasColumnName("address");
            entity.Property(e => e.Channel).HasColumnName("channel");
            entity.Property(e => e.CidPrefixes)
                .HasDefaultValueSql("''::text")
                .HasColumnName("cidPrefixes");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Trigger).HasColumnName("trigger");
        });

        modelBuilder.Entity<MsgRule>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("MsgRule_pkey");

            entity.ToTable("MsgRule");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Body).HasColumnName("body");
            entity.Property(e => e.CancelCodes)
                .HasDefaultValueSql("'2'::text")
                .HasColumnName("cancelCodes");
            entity.Property(e => e.CancelListCodes)
                .HasDefaultValueSql("'3'::text")
                .HasColumnName("cancelListCodes");
            entity.Property(e => e.CancelReason)
                .HasDefaultValueSql("'Cancelado pelo paciente por mensagem'::text")
                .HasColumnName("cancelReason");
            entity.Property(e => e.Cbos)
                .HasDefaultValueSql("''::text")
                .HasColumnName("cbos");
            entity.Property(e => e.Channel).HasColumnName("channel");
            entity.Property(e => e.ConfirmCodes)
                .HasDefaultValueSql("'1'::text")
                .HasColumnName("confirmCodes");
            entity.Property(e => e.DaysBefore).HasColumnName("daysBefore");
            entity.Property(e => e.Exams)
                .HasDefaultValueSql("''::text")
                .HasColumnName("exams");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Professionals)
                .HasDefaultValueSql("''::text")
                .HasColumnName("professionals");
            entity.Property(e => e.SendTime).HasColumnName("sendTime");
            entity.Property(e => e.Specialties)
                .HasDefaultValueSql("''::text")
                .HasColumnName("specialties");
            entity.Property(e => e.Subject).HasColumnName("subject");
            entity.Property(e => e.Trigger).HasColumnName("trigger");
            entity.Property(e => e.Units)
                .HasDefaultValueSql("''::text")
                .HasColumnName("units");
        });

        modelBuilder.Entity<NotifContact>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("NotifContact_pkey");

            entity.ToTable("NotifContact");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.NotificationId).HasColumnName("notificationId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Phone).HasColumnName("phone");
            entity.Property(e => e.Relation).HasColumnName("relation");
        });

        modelBuilder.Entity<NotifFollowUp>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("NotifFollowUp_pkey");

            entity.ToTable("NotifFollowUp");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'ACOMPANHAMENTO'::text")
                .HasColumnName("kind");
            entity.Property(e => e.NotificationId).HasColumnName("notificationId");
            entity.Property(e => e.Text).HasColumnName("text");
        });

        modelBuilder.Entity<NotifTest>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("NotifTest_pkey");

            entity.ToTable("NotifTest");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CollectedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("collectedAt");
            entity.Property(e => e.Lab).HasColumnName("lab");
            entity.Property(e => e.NotificationId).HasColumnName("notificationId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Result).HasColumnName("result");
            entity.Property(e => e.Source)
                .HasDefaultValueSql("'MANUAL'::text")
                .HasColumnName("source");
            entity.Property(e => e.Type).HasColumnName("type");
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Notification_pkey");

            entity.ToTable("Notification");

            entity.HasIndex(e => e.Number, "Notification_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Agravo).HasColumnName("agravo");
            entity.Property(e => e.Cid).HasColumnName("cid");
            entity.Property(e => e.CloseReason).HasColumnName("closeReason");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.Data).HasColumnName("data");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Lat).HasColumnName("lat");
            entity.Property(e => e.Lng).HasColumnName("lng");
            entity.Property(e => e.NotifiedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("notifiedAt");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Professional).HasColumnName("professional");
            entity.Property(e => e.Severity).HasColumnName("severity");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'EM_INVESTIGACAO'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<OmbCase>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("OmbCase_pkey");

            entity.ToTable("OmbCase");

            entity.HasIndex(e => e.Protocol, "OmbCase_protocol_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Anonymous).HasColumnName("anonymous");
            entity.Property(e => e.ClosedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("closedAt");
            entity.Property(e => e.Complainant).HasColumnName("complainant");
            entity.Property(e => e.Contact).HasColumnName("contact");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Deadline)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("deadline");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Origin).HasColumnName("origin");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Priority)
                .HasDefaultValueSql("'MEDIA'::text")
                .HasColumnName("priority");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.ProfessionalName).HasColumnName("professionalName");
            entity.Property(e => e.Protocol).HasColumnName("protocol");
            entity.Property(e => e.Sector).HasColumnName("sector");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ABERTA'::text")
                .HasColumnName("status");
            entity.Property(e => e.Subject).HasColumnName("subject");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<OmbQuestion>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("OmbQuestion_pkey");

            entity.ToTable("OmbQuestion");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Position)
                .HasDefaultValue(1)
                .HasColumnName("position");
            entity.Property(e => e.Required)
                .HasDefaultValue(true)
                .HasColumnName("required");
            entity.Property(e => e.Text).HasColumnName("text");
            entity.Property(e => e.Type).HasColumnName("type");
        });

        modelBuilder.Entity<OmbStep>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("OmbStep_pkey");

            entity.ToTable("OmbStep");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CaseId).HasColumnName("caseId");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Opinion).HasColumnName("opinion");
            entity.Property(e => e.Responsible).HasColumnName("responsible");
            entity.Property(e => e.StatusAfter).HasColumnName("statusAfter");
        });

        modelBuilder.Entity<OmbSurveyResponse>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("OmbSurveyResponse_pkey");

            entity.ToTable("OmbSurveyResponse");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AnsweredAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("answeredAt");
            entity.Property(e => e.Answers).HasColumnName("answers");
            entity.Property(e => e.Average).HasColumnName("average");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.EncounterId).HasColumnName("encounterId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<Ombudsman>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Ombudsman_pkey");

            entity.ToTable("Ombudsman");

            entity.HasIndex(e => e.Protocol, "Ombudsman_protocol_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.Protocol).HasColumnName("protocol");
            entity.Property(e => e.Response).HasColumnName("response");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ABERTA'::text")
                .HasColumnName("status");
            entity.Property(e => e.Subject).HasColumnName("subject");
            entity.Property(e => e.Text).HasColumnName("text");
            entity.Property(e => e.Type).HasColumnName("type");
        });

        modelBuilder.Entity<OnCallShift>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("OnCallShift_pkey");

            entity.ToTable("OnCallShift");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.EndAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("endAt");
            entity.Property(e => e.Note).HasColumnName("note");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.StartAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("startAt");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<PanelCall>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PanelCall_pkey");

            entity.ToTable("PanelCall");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CalledAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("calledAt");
            entity.Property(e => e.PatientInitials).HasColumnName("patientInitials");
            entity.Property(e => e.Room).HasColumnName("room");
            entity.Property(e => e.Sector).HasColumnName("sector");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<Patient>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Patient_pkey");

            entity.ToTable("Patient");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Area).HasColumnName("area");
            entity.Property(e => e.BirthDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("birthDate");
            entity.Property(e => e.Cep).HasColumnName("cep");
            entity.Property(e => e.City).HasColumnName("city");
            entity.Property(e => e.Cns).HasColumnName("cns");
            entity.Property(e => e.Contacts).HasColumnName("contacts");
            entity.Property(e => e.Cpf).HasColumnName("cpf");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.District).HasColumnName("district");
            entity.Property(e => e.Email).HasColumnName("email");
            entity.Property(e => e.FatherName).HasColumnName("fatherName");
            entity.Property(e => e.HealthPlan).HasColumnName("healthPlan");
            entity.Property(e => e.Homeless).HasColumnName("homeless");
            entity.Property(e => e.InactiveAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("inactiveAt");
            entity.Property(e => e.InactiveReason).HasColumnName("inactiveReason");
            entity.Property(e => e.MergedIntoId).HasColumnName("mergedIntoId");
            entity.Property(e => e.MotherId).HasColumnName("motherId");
            entity.Property(e => e.MotherName).HasColumnName("motherName");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.NameKey).HasColumnName("nameKey");
            entity.Property(e => e.Nationality)
                .HasDefaultValueSql("'Brasileira'::text")
                .HasColumnName("nationality");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.Observations).HasColumnName("observations");
            entity.Property(e => e.Phone).HasColumnName("phone");
            entity.Property(e => e.Photo).HasColumnName("photo");
            entity.Property(e => e.Race).HasColumnName("race");
            entity.Property(e => e.Rg).HasColumnName("rg");
            entity.Property(e => e.Sex).HasColumnName("sex");
            entity.Property(e => e.SocialName).HasColumnName("socialName");
            entity.Property(e => e.Street).HasColumnName("street");
            entity.Property(e => e.Uf).HasColumnName("uf");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("updatedAt");
            entity.Property(e => e.UseSocial).HasColumnName("useSocial");
            entity.Property(e => e.Workplace).HasColumnName("workplace");
        });

        modelBuilder.Entity<PatientMerge>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PatientMerge_pkey");

            entity.ToTable("PatientMerge");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.KeptId).HasColumnName("keptId");
            entity.Property(e => e.RemovedId).HasColumnName("removedId");
            entity.Property(e => e.Snapshot).HasColumnName("snapshot");
            entity.Property(e => e.UserName).HasColumnName("userName");
        });

        modelBuilder.Entity<PatientNote>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PatientNote_pkey");

            entity.ToTable("PatientNote");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Text).HasColumnName("text");
            entity.Property(e => e.UserId).HasColumnName("userId");
            entity.Property(e => e.UserName).HasColumnName("userName");

            entity.HasOne(d => d.Patient).WithMany(p => p.PatientNotes)
                .HasForeignKey(d => d.PatientId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("PatientNote_patientId_fkey");
        });

        modelBuilder.Entity<Pet>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Pet_pkey");

            entity.ToTable("Pet");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgeMonths).HasColumnName("ageMonths");
            entity.Property(e => e.Breed).HasColumnName("breed");
            entity.Property(e => e.Coat).HasColumnName("coat");
            entity.Property(e => e.DwellingId).HasColumnName("dwellingId");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Sex).HasColumnName("sex");
            entity.Property(e => e.Species).HasColumnName("species");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'VIVO'::text")
                .HasColumnName("status");
        });

        modelBuilder.Entity<Ppi>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Ppi_pkey");

            entity.ToTable("Ppi");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Agg).HasColumnName("agg");
            entity.Property(e => e.AggregateId).HasColumnName("aggregateId");
            entity.Property(e => e.DestCity).HasColumnName("destCity");
            entity.Property(e => e.ExtraQty).HasColumnName("extraQty");
            entity.Property(e => e.ExtraValue).HasColumnName("extraValue");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ATIVO'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.UsedQty).HasColumnName("usedQty");
            entity.Property(e => e.UsedValue).HasColumnName("usedValue");
            entity.Property(e => e.Value).HasColumnName("value");
            entity.Property(e => e.Year).HasColumnName("year");
        });

        modelBuilder.Entity<PpiAggregate>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PpiAggregate_pkey");

            entity.ToTable("PpiAggregate");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Codes).HasColumnName("codes");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ATIVO'::text")
                .HasColumnName("status");
        });

        modelBuilder.Entity<Pregnancy>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Pregnancy_pkey");

            entity.ToTable("Pregnancy");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Dpp)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("dpp");
            entity.Property(e => e.Dum)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("dum");
            entity.Property(e => e.EndedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("endedAt");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Risk)
                .HasDefaultValueSql("'HABITUAL'::text")
                .HasColumnName("risk");
        });

        modelBuilder.Entity<Prescription>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Prescription_pkey");

            entity.ToTable("Prescription");

            entity.HasIndex(e => e.Number, "Prescription_number_key").IsUnique();

            entity.HasIndex(e => e.QrToken, "Prescription_qrToken_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Controlled).HasColumnName("controlled");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Dispensed).HasColumnName("dispensed");
            entity.Property(e => e.EncounterId).HasColumnName("encounterId");
            entity.Property(e => e.Items).HasColumnName("items");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.QrToken).HasColumnName("qrToken");

            entity.HasOne(d => d.Encounter).WithMany(p => p.Prescriptions)
                .HasForeignKey(d => d.EncounterId)
                .HasConstraintName("Prescription_encounterId_fkey");
        });

        modelBuilder.Entity<PreventiveExam>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PreventiveExam_pkey");

            entity.ToTable("PreventiveExam");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BreastStatus).HasColumnName("breastStatus");
            entity.Property(e => e.CervixStatus).HasColumnName("cervixStatus");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Professional).HasColumnName("professional");
        });

        modelBuilder.Entity<Procedure>(entity =>
        {
            entity.HasKey(e => e.Code).HasName("Procedure_pkey");

            entity.ToTable("Procedure");

            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.CarenceDays).HasColumnName("carenceDays");
            entity.Property(e => e.Competence).HasColumnName("competence");
            entity.Property(e => e.Complexity).HasColumnName("complexity");
            entity.Property(e => e.Guidance).HasColumnName("guidance");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'CONSULTA'::text")
                .HasColumnName("kind");
            entity.Property(e => e.MaxAge).HasColumnName("maxAge");
            entity.Property(e => e.MaxAgeMonths).HasColumnName("maxAgeMonths");
            entity.Property(e => e.MinAge).HasColumnName("minAge");
            entity.Property(e => e.MinAgeMonths).HasColumnName("minAgeMonths");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.QtyMax).HasColumnName("qtyMax");
            entity.Property(e => e.Sex).HasColumnName("sex");
            entity.Property(e => e.Value).HasColumnName("value");
        });

        modelBuilder.Entity<ProcedureGroup>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProcedureGroup_pkey");

            entity.ToTable("ProcedureGroup");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Codes).HasColumnName("codes");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Prefix).HasColumnName("prefix");
        });

        modelBuilder.Entity<ProcedureLimit>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProcedureLimit_pkey");

            entity.ToTable("ProcedureLimit");

            entity.HasIndex(e => new { e.ProcedureCode, e.Month }, "ProcedureLimit_procedureCode_month_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LimitValue).HasColumnName("limitValue");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.UsedValue).HasColumnName("usedValue");
        });

        modelBuilder.Entity<ProcedureOccupation>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProcedureOccupation_pkey");

            entity.ToTable("ProcedureOccupation");

            entity.HasIndex(e => new { e.Code, e.Cbo }, "ProcedureOccupation_code_cbo_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Cbo).HasColumnName("cbo");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Competence).HasColumnName("competence");
        });

        modelBuilder.Entity<ProductionPlan>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProductionPlan_pkey");

            entity.ToTable("ProductionPlan");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<ProfCertificate>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProfCertificate_pkey");

            entity.ToTable("ProfCertificate");

            entity.HasIndex(e => e.Fingerprint, "ProfCertificate_fingerprint_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Fingerprint).HasColumnName("fingerprint");
            entity.Property(e => e.Issuer).HasColumnName("issuer");
            entity.Property(e => e.NotAfter)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("notAfter");
            entity.Property(e => e.NotBefore)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("notBefore");
            entity.Property(e => e.Pem).HasColumnName("pem");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.RegisteredAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("registeredAt");
            entity.Property(e => e.RevokedReason).HasColumnName("revokedReason");
            entity.Property(e => e.Serial).HasColumnName("serial");
            entity.Property(e => e.Subject).HasColumnName("subject");
        });

        modelBuilder.Entity<ProfIndicator>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProfIndicator_pkey");

            entity.ToTable("ProfIndicator");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Codes).HasColumnName("codes");
            entity.Property(e => e.Mode)
                .HasDefaultValueSql("'MANUAL'::text")
                .HasColumnName("mode");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Unit)
                .HasDefaultValueSql("'un'::text")
                .HasColumnName("unit");
        });

        modelBuilder.Entity<Professional>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Professional_pkey");

            entity.ToTable("Professional");

            entity.HasIndex(e => e.Cns, "Professional_cns_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Cbo).HasColumnName("cbo");
            entity.Property(e => e.Cns).HasColumnName("cns");
            entity.Property(e => e.Council).HasColumnName("council");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.UnitId).HasColumnName("unitId");

            entity.HasOne(d => d.Specialty).WithMany(p => p.Professionals)
                .HasForeignKey(d => d.SpecialtyId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("Professional_specialtyId_fkey");

            entity.HasOne(d => d.Unit).WithMany(p => p.Professionals)
                .HasForeignKey(d => d.UnitId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("Professional_unitId_fkey");
        });

        modelBuilder.Entity<ProfessionalHour>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProfessionalHours_pkey");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.End).HasColumnName("end");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Start).HasColumnName("start");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.Weekday).HasColumnName("weekday");
        });

        modelBuilder.Entity<Program>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Program_pkey");

            entity.ToTable("Program");

            entity.HasIndex(e => e.Code, "Program_code_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Level)
                .HasDefaultValueSql("'MUNICIPAL'::text")
                .HasColumnName("level");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.SexRule).HasColumnName("sexRule");
            entity.Property(e => e.Template).HasColumnName("template");
        });

        modelBuilder.Entity<ProgramDispense>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProgramDispense_pkey");

            entity.ToTable("ProgramDispense");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.EnrollmentId).HasColumnName("enrollmentId");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.Qty).HasColumnName("qty");
        });

        modelBuilder.Entity<ProgramEnrollment>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProgramEnrollment_pkey");

            entity.ToTable("ProgramEnrollment");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Data)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("data");
            entity.Property(e => e.EnrolledAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("enrolledAt");
            entity.Property(e => e.ExitReason).HasColumnName("exitReason");
            entity.Property(e => e.ExitedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("exitedAt");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProgramId).HasColumnName("programId");
        });

        modelBuilder.Entity<ProgramMedicine>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProgramMedicine_pkey");

            entity.ToTable("ProgramMedicine");

            entity.HasIndex(e => new { e.ProgramId, e.ItemId }, "ProgramMedicine_programId_itemId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.ProgramId).HasColumnName("programId");
        });

        modelBuilder.Entity<ProgramSchedule>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProgramSchedule_pkey");

            entity.ToTable("ProgramSchedule");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.EnrollmentId).HasColumnName("enrollmentId");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Label).HasColumnName("label");
            entity.Property(e => e.LastDone)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("lastDone");
            entity.Property(e => e.NextDue)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("nextDue");
            entity.Property(e => e.PeriodDays).HasColumnName("periodDays");
        });

        modelBuilder.Entity<ProgramVisit>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProgramVisit_pkey");

            entity.ToTable("ProgramVisit");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AttendedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("attendedAt");
            entity.Property(e => e.Data)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("data");
            entity.Property(e => e.EnrollmentId).HasColumnName("enrollmentId");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.Professional).HasColumnName("professional");
            entity.Property(e => e.ReceivedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("receivedAt");
            entity.Property(e => e.ReceivedBy).HasColumnName("receivedBy");
            entity.Property(e => e.Stage)
                .HasDefaultValueSql("'RECEPCAO'::text")
                .HasColumnName("stage");
        });

        modelBuilder.Entity<Property>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Property_pkey");

            entity.ToTable("Property");

            entity.HasIndex(e => e.QrToken, "Property_qrToken_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.BlockId).HasColumnName("blockId");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Lat).HasColumnName("lat");
            entity.Property(e => e.Lng).HasColumnName("lng");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.QrToken).HasColumnName("qrToken");
            entity.Property(e => e.Street).HasColumnName("street");
        });

        modelBuilder.Entity<ProtocolPosition>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProtocolPosition_pkey");

            entity.ToTable("ProtocolPosition");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Order).HasColumnName("order");
            entity.Property(e => e.Priority)
                .HasDefaultValue(3)
                .HasColumnName("priority");
            entity.Property(e => e.ProtocolId).HasColumnName("protocolId");

            entity.HasOne(d => d.Protocol).WithMany(p => p.ProtocolPositions)
                .HasForeignKey(d => d.ProtocolId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("ProtocolPosition_protocolId_fkey");
        });

        modelBuilder.Entity<ProtocolQuestion>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ProtocolQuestion_pkey");

            entity.ToTable("ProtocolQuestion");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Boost).HasColumnName("boost");
            entity.Property(e => e.MustBe).HasColumnName("mustBe");
            entity.Property(e => e.Options).HasColumnName("options");
            entity.Property(e => e.Order).HasColumnName("order");
            entity.Property(e => e.ProtocolId).HasColumnName("protocolId");
            entity.Property(e => e.Required)
                .HasDefaultValue(true)
                .HasColumnName("required");
            entity.Property(e => e.Text).HasColumnName("text");
            entity.Property(e => e.Type)
                .HasDefaultValueSql("'TEXTO'::text")
                .HasColumnName("type");

            entity.HasOne(d => d.Protocol).WithMany(p => p.ProtocolQuestions)
                .HasForeignKey(d => d.ProtocolId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("ProtocolQuestion_protocolId_fkey");
        });

        modelBuilder.Entity<PurchaseLine>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PurchaseLine_pkey");

            entity.ToTable("PurchaseLine");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.Note).HasColumnName("note");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.ReceivedQty).HasColumnName("receivedQty");
            entity.Property(e => e.RequestId).HasColumnName("requestId");

            entity.HasOne(d => d.Request).WithMany(p => p.PurchaseLines)
                .HasForeignKey(d => d.RequestId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("PurchaseLine_requestId_fkey");
        });

        modelBuilder.Entity<PurchaseRequest>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PurchaseRequest_pkey");

            entity.ToTable("PurchaseRequest");

            entity.HasIndex(e => e.Number, "PurchaseRequest_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.ExpectedDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("expectedDate");
            entity.Property(e => e.Note).HasColumnName("note");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ABERTA'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<Quotum>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Quota_pkey");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ExtraQty).HasColumnName("extraQty");
            entity.Property(e => e.ExtraValue).HasColumnName("extraValue");
            entity.Property(e => e.Label).HasColumnName("label");
            entity.Property(e => e.LimitQty).HasColumnName("limitQty");
            entity.Property(e => e.LimitValue).HasColumnName("limitValue");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.OriginUnit).HasColumnName("originUnit");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ATIVA'::text")
                .HasColumnName("status");
            entity.Property(e => e.UsedQty).HasColumnName("usedQty");
            entity.Property(e => e.UsedValue).HasColumnName("usedValue");
            entity.Property(e => e.WeeklyLimit).HasColumnName("weeklyLimit");
        });

        modelBuilder.Entity<ReasonDef>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ReasonDef_pkey");

            entity.ToTable("ReasonDef");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Domain).HasColumnName("domain");
            entity.Property(e => e.Fields).HasColumnName("fields");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<Recommendation>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Recommendation_pkey");

            entity.ToTable("Recommendation");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'CONSULTA'::text")
                .HasColumnName("kind");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.Text).HasColumnName("text");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<ReportGroup>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ReportGroup_pkey");

            entity.ToTable("ReportGroup");

            entity.HasIndex(e => e.Name, "ReportGroup_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.Icon)
                .HasDefaultValueSql("'folder'::text")
                .HasColumnName("icon");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<ReportSource>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ReportSource_pkey");

            entity.ToTable("ReportSource");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.GroupId).HasColumnName("groupId");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Layout).HasColumnName("layout");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Roles).HasColumnName("roles");
            entity.Property(e => e.Sql).HasColumnName("sql");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("updatedAt");
            entity.Property(e => e.UserIds).HasColumnName("userIds");
            entity.Property(e => e.Wizard).HasColumnName("wizard");
        });

        modelBuilder.Entity<Requester>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Requester_pkey");

            entity.ToTable("Requester");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BirthDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("birthDate");
            entity.Property(e => e.Cns).HasColumnName("cns");
            entity.Property(e => e.Contact).HasColumnName("contact");
            entity.Property(e => e.Council).HasColumnName("council");
            entity.Property(e => e.Cpf).HasColumnName("cpf");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Sex).HasColumnName("sex");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<Requirement>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Requirement_pkey");

            entity.ToTable("Requirement");

            entity.Property(e => e.Id)
                .ValueGeneratedNever()
                .HasColumnName("id");
            entity.Property(e => e.Module).HasColumnName("module");
            entity.Property(e => e.Note).HasColumnName("note");
            entity.Property(e => e.Risk).HasColumnName("risk");
            entity.Property(e => e.Route).HasColumnName("route");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'PLANEJADO'::text")
                .HasColumnName("status");
            entity.Property(e => e.Text).HasColumnName("text");
        });

        modelBuilder.Entity<RequisitionLine>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("RequisitionLine_pkey");

            entity.ToTable("RequisitionLine");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.Note).HasColumnName("note");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.RequisitionId).HasColumnName("requisitionId");
            entity.Property(e => e.ServedQty).HasColumnName("servedQty");

            entity.HasOne(d => d.Requisition).WithMany(p => p.RequisitionLines)
                .HasForeignKey(d => d.RequisitionId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("RequisitionLine_requisitionId_fkey");
        });

        modelBuilder.Entity<ReserveReason>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ReserveReason_pkey");

            entity.ToTable("ReserveReason");

            entity.HasIndex(e => e.Name, "ReserveReason_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Color)
                .HasDefaultValueSql("'#E11D48'::text")
                .HasColumnName("color");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<RiskProtocol>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("RiskProtocol_pkey");

            entity.ToTable("RiskProtocol");

            entity.HasIndex(e => e.Name, "RiskProtocol_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.DefaultLevel)
                .HasDefaultValue(5)
                .HasColumnName("defaultLevel");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Rules).HasColumnName("rules");
        });

        modelBuilder.Entity<Room>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Room_pkey");

            entity.ToTable("Room");

            entity.HasIndex(e => new { e.UnitId, e.Name }, "Room_unitId_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'AMBULATORIO'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<RouteQuotum>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("RouteQuota_pkey");

            entity.HasIndex(e => new { e.RouteId, e.Period }, "RouteQuota_routeId_period_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Period).HasColumnName("period");
            entity.Property(e => e.QtyLimit).HasColumnName("qtyLimit");
            entity.Property(e => e.RouteId).HasColumnName("routeId");
            entity.Property(e => e.UsedQty).HasColumnName("usedQty");
            entity.Property(e => e.UsedValue).HasColumnName("usedValue");
            entity.Property(e => e.ValueLimit).HasColumnName("valueLimit");
        });

        modelBuilder.Entity<RouteSchedule>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("RouteSchedule_pkey");

            entity.ToTable("RouteSchedule");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BoardingPlace).HasColumnName("boardingPlace");
            entity.Property(e => e.Capacity).HasColumnName("capacity");
            entity.Property(e => e.Depart).HasColumnName("depart");
            entity.Property(e => e.RouteId).HasColumnName("routeId");
            entity.Property(e => e.Weekday).HasColumnName("weekday");
        });

        modelBuilder.Entity<RxTemplate>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("RxTemplate_pkey");

            entity.ToTable("RxTemplate");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Items).HasColumnName("items");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
        });

        modelBuilder.Entity<SampleStep>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SampleStep_pkey");

            entity.ToTable("SampleStep");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.SampleId).HasColumnName("sampleId");
            entity.Property(e => e.Step).HasColumnName("step");
        });

        modelBuilder.Entity<SanitaryLicense>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SanitaryLicense_pkey");

            entity.ToTable("SanitaryLicense");

            entity.HasIndex(e => e.Number, "SanitaryLicense_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AccountantId).HasColumnName("accountantId");
            entity.Property(e => e.Cnae).HasColumnName("cnae");
            entity.Property(e => e.EstablishmentId).HasColumnName("establishmentId");
            entity.Property(e => e.Fee).HasColumnName("fee");
            entity.Property(e => e.IssuedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("issuedAt");
            entity.Property(e => e.LastInspection)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("lastInspection");
            entity.Property(e => e.NextInspection)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("nextInspection");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.Paid).HasColumnName("paid");
            entity.Property(e => e.PaidAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("paidAt");
            entity.Property(e => e.Services).HasColumnName("services");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'VIGENTE'::text")
                .HasColumnName("status");
            entity.Property(e => e.ValidUntil)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("validUntil");
            entity.Property(e => e.Year).HasColumnName("year");
        });

        modelBuilder.Entity<SchedRequest>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SchedRequest_pkey");

            entity.ToTable("SchedRequest");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AppointmentId).HasColumnName("appointmentId");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.External).HasColumnName("external");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.LabCnes).HasColumnName("labCnes");
            entity.Property(e => e.LabName).HasColumnName("labName");
            entity.Property(e => e.Municipality).HasColumnName("municipality");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.OriginUnitId).HasColumnName("originUnitId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.RequesterEntity).HasColumnName("requesterEntity");
            entity.Property(e => e.RequesterName).HasColumnName("requesterName");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ABERTA'::text")
                .HasColumnName("status");
            entity.Property(e => e.WithoutEncounter).HasColumnName("withoutEncounter");
        });

        modelBuilder.Entity<ScheduleRecommendation>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ScheduleRecommendation_pkey");

            entity.ToTable("ScheduleRecommendation");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Complement).HasColumnName("complement");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.Text).HasColumnName("text");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<Session>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Session_pkey");

            entity.ToTable("Session");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Ip).HasColumnName("ip");
            entity.Property(e => e.LastActivity)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("lastActivity");
            entity.Property(e => e.UserId).HasColumnName("userId");

            entity.HasOne(d => d.User).WithMany(p => p.Sessions)
                .HasForeignKey(d => d.UserId)
                .HasConstraintName("Session_userId_fkey");
        });

        modelBuilder.Entity<Setting>(entity =>
        {
            entity.HasKey(e => e.Key).HasName("Setting_pkey");

            entity.ToTable("Setting");

            entity.Property(e => e.Key).HasColumnName("key");
            entity.Property(e => e.Value).HasColumnName("value");
        });

        modelBuilder.Entity<SigtapImport>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SigtapImport_pkey");

            entity.ToTable("SigtapImport");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.By).HasColumnName("by");
            entity.Property(e => e.Competence).HasColumnName("competence");
            entity.Property(e => e.Errors).HasColumnName("errors");
            entity.Property(e => e.Ignored).HasColumnName("ignored");
            entity.Property(e => e.Inserted).HasColumnName("inserted");
            entity.Property(e => e.Occupations).HasColumnName("occupations");
            entity.Property(e => e.Unchanged).HasColumnName("unchanged");
            entity.Property(e => e.Updated).HasColumnName("updated");
        });

        modelBuilder.Entity<SlaughterInspection>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SlaughterInspection_pkey");

            entity.ToTable("SlaughterInspection");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Animals).HasColumnName("animals");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.EstablishmentId).HasColumnName("establishmentId");
            entity.Property(e => e.Origin).HasColumnName("origin");
        });

        modelBuilder.Entity<SlotRule>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SlotRule_pkey");

            entity.ToTable("SlotRule");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Access)
                .HasDefaultValueSql("'AMBOS'::text")
                .HasColumnName("access");
            entity.Property(e => e.AgendaId).HasColumnName("agendaId");
            entity.Property(e => e.OriginUnits).HasColumnName("originUnits");
            entity.Property(e => e.ProcedureCodes).HasColumnName("procedureCodes");
            entity.Property(e => e.ProcedureGroupId).HasColumnName("procedureGroupId");
            entity.Property(e => e.ReasonId).HasColumnName("reasonId");
            entity.Property(e => e.Regions).HasColumnName("regions");
            entity.Property(e => e.Roles).HasColumnName("roles");
            entity.Property(e => e.Time).HasColumnName("time");
            entity.Property(e => e.Turn).HasColumnName("turn");
        });

        modelBuilder.Entity<SocialBenefit>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SocialBenefit_pkey");

            entity.ToTable("SocialBenefit");

            entity.HasIndex(e => e.Name, "SocialBenefit_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.BillsBpa).HasColumnName("billsBpa");
            entity.Property(e => e.ControlsValue).HasColumnName("controlsValue");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'OUTRO'::text")
                .HasColumnName("kind");
            entity.Property(e => e.MaxPerMonth).HasColumnName("maxPerMonth");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.RequiresCid).HasColumnName("requiresCid");
            entity.Property(e => e.Sensitive).HasColumnName("sensitive");
            entity.Property(e => e.UnitValue).HasColumnName("unitValue");
        });

        modelBuilder.Entity<SocialService>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SocialService_pkey");

            entity.ToTable("SocialService");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AttendantName).HasColumnName("attendantName");
            entity.Property(e => e.BenefitId).HasColumnName("benefitId");
            entity.Property(e => e.CancelReason).HasColumnName("cancelReason");
            entity.Property(e => e.Cid).HasColumnName("cid");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Extra)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("extra");
            entity.Property(e => e.FamilySize).HasColumnName("familySize");
            entity.Property(e => e.Income).HasColumnName("income");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.OriginUnitId).HasColumnName("originUnitId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Qty)
                .HasDefaultValue(1)
                .HasColumnName("qty");
            entity.Property(e => e.Reason).HasColumnName("reason");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ATIVO'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.Value).HasColumnName("value");
        });

        modelBuilder.Entity<Specialty>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Specialty_pkey");

            entity.ToTable("Specialty");

            entity.HasIndex(e => e.Name, "Specialty_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CarenciaDays).HasColumnName("carenciaDays");
            entity.Property(e => e.Cbo).HasColumnName("cbo");
            entity.Property(e => e.Guidance).HasColumnName("guidance");
            entity.Property(e => e.MaxAge).HasColumnName("maxAge");
            entity.Property(e => e.MinAge).HasColumnName("minAge");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.ValidityDays).HasColumnName("validityDays");
        });

        modelBuilder.Entity<SpendLimit>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("SpendLimit_pkey");

            entity.ToTable("SpendLimit");

            entity.HasIndex(e => new { e.UnitId, e.Year, e.Month, e.GroupName }, "SpendLimit_unitId_year_month_groupName_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ExtraQty).HasColumnName("extraQty");
            entity.Property(e => e.ExtraValue).HasColumnName("extraValue");
            entity.Property(e => e.GroupName)
                .HasDefaultValueSql("''::text")
                .HasColumnName("groupName");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.QtyLimit).HasColumnName("qtyLimit");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ATIVO'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.UsedQty).HasColumnName("usedQty");
            entity.Property(e => e.UsedValue).HasColumnName("usedValue");
            entity.Property(e => e.ValueLimit).HasColumnName("valueLimit");
            entity.Property(e => e.Year).HasColumnName("year");
        });

        modelBuilder.Entity<StockCompetence>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("StockCompetence_pkey");

            entity.ToTable("StockCompetence");

            entity.HasIndex(e => e.Month, "StockCompetence_month_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ClosedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("closedAt");
            entity.Property(e => e.ClosedBy).HasColumnName("closedBy");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.Snapshot).HasColumnName("snapshot");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ABERTA'::text")
                .HasColumnName("status");
        });

        modelBuilder.Entity<StockLot>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("StockLot_pkey");

            entity.ToTable("StockLot");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Blocked).HasColumnName("blocked");
            entity.Property(e => e.Cost).HasColumnName("cost");
            entity.Property(e => e.Expiry)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("expiry");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.Lot).HasColumnName("lot");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.UnitId).HasColumnName("unitId");

            entity.HasOne(d => d.Item).WithMany(p => p.StockLots)
                .HasForeignKey(d => d.ItemId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("StockLot_itemId_fkey");

            entity.HasOne(d => d.Unit).WithMany(p => p.StockLots)
                .HasForeignKey(d => d.UnitId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("StockLot_unitId_fkey");
        });

        modelBuilder.Entity<StockMovement>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("StockMovement_pkey");

            entity.ToTable("StockMovement");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.CostCenterId).HasColumnName("costCenterId");
            entity.Property(e => e.ItemId).HasColumnName("itemId");
            entity.Property(e => e.LotId).HasColumnName("lotId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.PrescriptionNumber).HasColumnName("prescriptionNumber");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.Reason).HasColumnName("reason");
            entity.Property(e => e.RequisitionId).HasColumnName("requisitionId");
            entity.Property(e => e.ToUnitId).HasColumnName("toUnitId");
            entity.Property(e => e.Type).HasColumnName("type");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.UserName).HasColumnName("userName");

            entity.HasOne(d => d.Item).WithMany(p => p.StockMovements)
                .HasForeignKey(d => d.ItemId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("StockMovement_itemId_fkey");

            entity.HasOne(d => d.Lot).WithMany(p => p.StockMovements)
                .HasForeignKey(d => d.LotId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("StockMovement_lotId_fkey");

            entity.HasOne(d => d.Patient).WithMany(p => p.StockMovements)
                .HasForeignKey(d => d.PatientId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("StockMovement_patientId_fkey");
        });

        modelBuilder.Entity<StockRequisition>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("StockRequisition_pkey");

            entity.ToTable("StockRequisition");

            entity.HasIndex(e => e.Number, "StockRequisition_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CostCenterId).HasColumnName("costCenterId");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.CreatedBy).HasColumnName("createdBy");
            entity.Property(e => e.FromUnitId).HasColumnName("fromUnitId");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.ServedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("servedAt");
            entity.Property(e => e.ServedBy).HasColumnName("servedBy");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'PENDENTE'::text")
                .HasColumnName("status");
            entity.Property(e => e.ToUnitId).HasColumnName("toUnitId");
        });

        modelBuilder.Entity<Team>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Team_pkey");

            entity.ToTable("Team");

            entity.HasIndex(e => e.Ine, "Team_ine_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.AreaId).HasColumnName("areaId");
            entity.Property(e => e.Imported).HasColumnName("imported");
            entity.Property(e => e.Ine).HasColumnName("ine");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'ESF'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<TeamMember>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TeamMember_pkey");

            entity.ToTable("TeamMember");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Role).HasColumnName("role");
            entity.Property(e => e.Since)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("since");
            entity.Property(e => e.TeamId).HasColumnName("teamId");
            entity.Property(e => e.Until)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("until");
        });

        modelBuilder.Entity<TfdProcess>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TfdProcess_pkey");

            entity.ToTable("TfdProcess");

            entity.HasIndex(e => e.Number, "TfdProcess_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AttendanceType).HasColumnName("attendanceType");
            entity.Property(e => e.Cid).HasColumnName("cid");
            entity.Property(e => e.DestUnit).HasColumnName("destUnit");
            entity.Property(e => e.Justification).HasColumnName("justification");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.OpenedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("openedAt");
            entity.Property(e => e.OriginCity).HasColumnName("originCity");
            entity.Property(e => e.OriginUnitId).HasColumnName("originUnitId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Professional).HasColumnName("professional");
            entity.Property(e => e.Specialty).HasColumnName("specialty");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'REQUERIDO'::text")
                .HasColumnName("status");
            entity.Property(e => e.StatusNote).HasColumnName("statusNote");
            entity.Property(e => e.Treatment).HasColumnName("treatment");
        });

        modelBuilder.Entity<TfdTravel>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TfdTravel_pkey");

            entity.ToTable("TfdTravel");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.City).HasColumnName("city");
            entity.Property(e => e.Done).HasColumnName("done");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.TfdId).HasColumnName("tfdId");
        });

        modelBuilder.Entity<TransportRoute>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TransportRoute_pkey");

            entity.ToTable("TransportRoute");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.BillingProfessional).HasColumnName("billingProfessional");
            entity.Property(e => e.ContractId).HasColumnName("contractId");
            entity.Property(e => e.Covenant).HasColumnName("covenant");
            entity.Property(e => e.DailyValue).HasColumnName("dailyValue");
            entity.Property(e => e.DestinationId).HasColumnName("destinationId");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.ProfessionalName).HasColumnName("professionalName");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.UnitValue).HasColumnName("unitValue");
            entity.Property(e => e.VehicleId).HasColumnName("vehicleId");
        });

        modelBuilder.Entity<TransportSupport>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TransportSupport_pkey");

            entity.ToTable("TransportSupport");

            entity.HasIndex(e => e.Number, "TransportSupport_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CompanionId).HasColumnName("companionId");
            entity.Property(e => e.CompanionProcedureCode).HasColumnName("companionProcedureCode");
            entity.Property(e => e.Days).HasColumnName("days");
            entity.Property(e => e.DestCity).HasColumnName("destCity");
            entity.Property(e => e.FromDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("fromDate");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.RouteId).HasColumnName("routeId");
            entity.Property(e => e.ToDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("toDate");
            entity.Property(e => e.Total).HasColumnName("total");
        });

        modelBuilder.Entity<Trip>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Trip_pkey");

            entity.ToTable("Trip");

            entity.HasIndex(e => new { e.RouteId, e.Date, e.Depart }, "Trip_routeId_date_depart_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Billing).HasColumnName("billing");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Depart).HasColumnName("depart");
            entity.Property(e => e.DriverId).HasColumnName("driverId");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.RouteId).HasColumnName("routeId");
            entity.Property(e => e.ScheduleId).HasColumnName("scheduleId");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'PLANEJADA'::text")
                .HasColumnName("status");
            entity.Property(e => e.VehicleId).HasColumnName("vehicleId");
        });

        modelBuilder.Entity<TripBooking>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TripBooking_pkey");

            entity.ToTable("TripBooking");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BoardingPlace).HasColumnName("boardingPlace");
            entity.Property(e => e.CompanionName).HasColumnName("companionName");
            entity.Property(e => e.CompanionPatientId).HasColumnName("companionPatientId");
            entity.Property(e => e.CompanionSeat).HasColumnName("companionSeat");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Motive).HasColumnName("motive");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Seat).HasColumnName("seat");
            entity.Property(e => e.Spontaneous).HasColumnName("spontaneous");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'AGENDADO'::text")
                .HasColumnName("status");
            entity.Property(e => e.TfdId).HasColumnName("tfdId");
            entity.Property(e => e.TripId).HasColumnName("tripId");
        });

        modelBuilder.Entity<TripExpense>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TripExpense_pkey");

            entity.ToTable("TripExpense");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.Total).HasColumnName("total");
            entity.Property(e => e.TripId).HasColumnName("tripId");
            entity.Property(e => e.TypeId).HasColumnName("typeId");
            entity.Property(e => e.UnitValue).HasColumnName("unitValue");
        });

        modelBuilder.Entity<TripProcedure>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TripProcedure_pkey");

            entity.ToTable("TripProcedure");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BookingId).HasColumnName("bookingId");
            entity.Property(e => e.Code).HasColumnName("code");
            entity.Property(e => e.Companion).HasColumnName("companion");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.Qty).HasColumnName("qty");
            entity.Property(e => e.TripId).HasColumnName("tripId");
            entity.Property(e => e.Value).HasColumnName("value");
        });

        modelBuilder.Entity<TrustAnchor>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("TrustAnchor_pkey");

            entity.ToTable("TrustAnchor");

            entity.HasIndex(e => e.Fingerprint, "TrustAnchor_fingerprint_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.AddedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("addedAt");
            entity.Property(e => e.Fingerprint).HasColumnName("fingerprint");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Pem).HasColumnName("pem");
        });

        modelBuilder.Entity<Unit>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Unit_pkey");

            entity.ToTable("Unit");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AdminFeePct).HasColumnName("adminFeePct");
            entity.Property(e => e.BillsBpa)
                .HasDefaultValue(true)
                .HasColumnName("billsBpa");
            entity.Property(e => e.Cnes).HasColumnName("cnes");
            entity.Property(e => e.ControlsContracts)
                .HasDefaultValue(true)
                .HasColumnName("controlsContracts");
            entity.Property(e => e.Defaulting).HasColumnName("defaulting");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Population).HasColumnName("population");
            entity.Property(e => e.PriorityEnabled)
                .HasDefaultValue(true)
                .HasColumnName("priorityEnabled");
            entity.Property(e => e.Region).HasColumnName("region");
            entity.Property(e => e.SpendControl).HasColumnName("spendControl");
            entity.Property(e => e.Type).HasColumnName("type");
        });

        modelBuilder.Entity<UnitCnesService>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("UnitCnesService_pkey");

            entity.ToTable("UnitCnesService");

            entity.HasIndex(e => new { e.UnitId, e.ServiceCode, e.Classification }, "UnitCnesService_unitId_serviceCode_classification_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Classification).HasColumnName("classification");
            entity.Property(e => e.ServiceCode).HasColumnName("serviceCode");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<UnitHour>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("UnitHours_pkey");

            entity.HasIndex(e => new { e.UnitId, e.Weekday }, "UnitHours_unitId_weekday_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Close).HasColumnName("close");
            entity.Property(e => e.Open).HasColumnName("open");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.Weekday).HasColumnName("weekday");
        });

        modelBuilder.Entity<UnitProcedure>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("UnitProcedure_pkey");

            entity.ToTable("UnitProcedure");

            entity.HasIndex(e => new { e.UnitId, e.ProcedureCode }, "UnitProcedure_unitId_procedureCode_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<UnitSector>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("UnitSector_pkey");

            entity.ToTable("UnitSector");

            entity.HasIndex(e => new { e.UnitId, e.Name }, "UnitSector_unitId_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<UnitService>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("UnitService_pkey");

            entity.ToTable("UnitService");

            entity.HasIndex(e => new { e.UnitId, e.Kind }, "UnitService_unitId_kind_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ContractId).HasColumnName("contractId");
            entity.Property(e => e.Covenant).HasColumnName("covenant");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("User_pkey");

            entity.ToTable("User");

            entity.HasIndex(e => e.Cpf, "User_cpf_key").IsUnique();

            entity.HasIndex(e => e.Email, "User_email_key").IsUnique();

            entity.HasIndex(e => e.Username, "User_username_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.AllowedDays).HasColumnName("allowedDays");
            entity.Property(e => e.AllowedEnd).HasColumnName("allowedEnd");
            entity.Property(e => e.AllowedStart).HasColumnName("allowedStart");
            entity.Property(e => e.BiometricEnabled).HasColumnName("biometricEnabled");
            entity.Property(e => e.Cpf).HasColumnName("cpf");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Email).HasColumnName("email");
            entity.Property(e => e.FailedAttempts).HasColumnName("failedAttempts");
            entity.Property(e => e.LockedUntil)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("lockedUntil");
            entity.Property(e => e.MustChange).HasColumnName("mustChange");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.NotifyWaitlist).HasColumnName("notifyWaitlist");
            entity.Property(e => e.PasswordChangedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("passwordChangedAt");
            entity.Property(e => e.PasswordExpiresDays)
                .HasDefaultValue(90)
                .HasColumnName("passwordExpiresDays");
            entity.Property(e => e.PasswordHash).HasColumnName("passwordHash");
            entity.Property(e => e.ProfessionalId).HasColumnName("professionalId");
            entity.Property(e => e.Role).HasColumnName("role");
            entity.Property(e => e.ScreenAccess).HasColumnName("screenAccess");
            entity.Property(e => e.TermAcceptedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("termAcceptedAt");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.Username).HasColumnName("username");
            entity.Property(e => e.WaitlistProcedureCodes).HasColumnName("waitlistProcedureCodes");
            entity.Property(e => e.WaitlistSpecialtyIds).HasColumnName("waitlistSpecialtyIds");

            entity.HasOne(d => d.Unit).WithMany(p => p.Users)
                .HasForeignKey(d => d.UnitId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("User_unitId_fkey");
        });

        modelBuilder.Entity<UserGroup>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("UserGroup_pkey");

            entity.ToTable("UserGroup");

            entity.HasIndex(e => e.Name, "UserGroup_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<UserGroupMember>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("UserGroupMember_pkey");

            entity.ToTable("UserGroupMember");

            entity.HasIndex(e => new { e.GroupId, e.PatientId }, "UserGroupMember_groupId_patientId_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.GroupId).HasColumnName("groupId");
            entity.Property(e => e.PatientId).HasColumnName("patientId");

            entity.HasOne(d => d.Group).WithMany(p => p.UserGroupMembers)
                .HasForeignKey(d => d.GroupId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("UserGroupMember_groupId_fkey");
        });

        modelBuilder.Entity<Vaccine>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Vaccine_pkey");

            entity.ToTable("Vaccine");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Doses)
                .HasDefaultValue(1)
                .HasColumnName("doses");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<VaccineApplication>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("VaccineApplication_pkey");

            entity.ToTable("VaccineApplication");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AppliedBy).HasColumnName("appliedBy");
            entity.Property(e => e.Date)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Dose).HasColumnName("dose");
            entity.Property(e => e.GroupName).HasColumnName("groupName");
            entity.Property(e => e.Lot).HasColumnName("lot");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.UnitId).HasColumnName("unitId");
            entity.Property(e => e.VaccineId).HasColumnName("vaccineId");

            entity.HasOne(d => d.Patient).WithMany(p => p.VaccineApplications)
                .HasForeignKey(d => d.PatientId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("VaccineApplication_patientId_fkey");

            entity.HasOne(d => d.Vaccine).WithMany(p => p.VaccineApplications)
                .HasForeignKey(d => d.VaccineId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("VaccineApplication_vaccineId_fkey");
        });

        modelBuilder.Entity<Vehicle>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("Vehicle_pkey");

            entity.ToTable("Vehicle");

            entity.HasIndex(e => e.Plate, "Vehicle_plate_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.EstablishmentId).HasColumnName("establishmentId");
            entity.Property(e => e.OwnerName).HasColumnName("ownerName");
            entity.Property(e => e.Plate).HasColumnName("plate");
            entity.Property(e => e.Type).HasColumnName("type");
        });

        modelBuilder.Entity<VehicleLicense>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("VehicleLicense_pkey");

            entity.ToTable("VehicleLicense");

            entity.HasIndex(e => e.Number, "VehicleLicense_number_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Fee).HasColumnName("fee");
            entity.Property(e => e.IssuedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("issuedAt");
            entity.Property(e => e.LicenseType).HasColumnName("licenseType");
            entity.Property(e => e.Number).HasColumnName("number");
            entity.Property(e => e.ValidUntil)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("validUntil");
            entity.Property(e => e.VehicleId).HasColumnName("vehicleId");
        });

        modelBuilder.Entity<VisaTask>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("VisaTask_pkey");

            entity.ToTable("VisaTask");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AssignedTo).HasColumnName("assignedTo");
            entity.Property(e => e.CitizenName).HasColumnName("citizenName");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.Data)
                .HasDefaultValueSql("'{}'::text")
                .HasColumnName("data");
            entity.Property(e => e.DueAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("dueAt");
            entity.Property(e => e.EstablishmentId).HasColumnName("establishmentId");
            entity.Property(e => e.ExecutedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("executedAt");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Motive).HasColumnName("motive");
            entity.Property(e => e.ParentId).HasColumnName("parentId");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'ABERTA'::text")
                .HasColumnName("status");
        });

        modelBuilder.Entity<VisitPlan>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("VisitPlan_pkey");

            entity.ToTable("VisitPlan");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgentId).HasColumnName("agentId");
            entity.Property(e => e.BlockId).HasColumnName("blockId");
            entity.Property(e => e.CycleId).HasColumnName("cycleId");
            entity.Property(e => e.PlannedDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("plannedDate");
            entity.Property(e => e.PropertyId).HasColumnName("propertyId");
            entity.Property(e => e.Target)
                .HasDefaultValue(1)
                .HasColumnName("target");
        });

        modelBuilder.Entity<VisitReason>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("VisitReason_pkey");

            entity.ToTable("VisitReason");

            entity.HasIndex(e => e.Name, "VisitReason_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        modelBuilder.Entity<WaitlistEntry>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("WaitlistEntry_pkey");

            entity.ToTable("WaitlistEntry");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AccessVia)
                .HasDefaultValueSql("'SOLICITANTE'::text")
                .HasColumnName("accessVia");
            entity.Property(e => e.Answers).HasColumnName("answers");
            entity.Property(e => e.AppointmentId).HasColumnName("appointmentId");
            entity.Property(e => e.Cid).HasColumnName("cid");
            entity.Property(e => e.DestUnit).HasColumnName("destUnit");
            entity.Property(e => e.ExpectedDate)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("expectedDate");
            entity.Property(e => e.IsReturn).HasColumnName("isReturn");
            entity.Property(e => e.Justification).HasColumnName("justification");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'CONSULTA'::text")
                .HasColumnName("kind");
            entity.Property(e => e.Laudo).HasColumnName("laudo");
            entity.Property(e => e.LaudoType)
                .HasDefaultValueSql("'NENHUM'::text")
                .HasColumnName("laudoType");
            entity.Property(e => e.ManualOrder).HasColumnName("manualOrder");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.OriginUnit).HasColumnName("originUnit");
            entity.Property(e => e.PatientId).HasColumnName("patientId");
            entity.Property(e => e.PositionName).HasColumnName("positionName");
            entity.Property(e => e.PrevStatus).HasColumnName("prevStatus");
            entity.Property(e => e.Priority)
                .HasDefaultValue(3)
                .HasColumnName("priority");
            entity.Property(e => e.PriorityCriterion).HasColumnName("priorityCriterion");
            entity.Property(e => e.PriorityLocked).HasColumnName("priorityLocked");
            entity.Property(e => e.ProcedureCode).HasColumnName("procedureCode");
            entity.Property(e => e.ProtocolId).HasColumnName("protocolId");
            entity.Property(e => e.RegulatedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("regulatedAt");
            entity.Property(e => e.RegulatedBy).HasColumnName("regulatedBy");
            entity.Property(e => e.RequestedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("requestedAt");
            entity.Property(e => e.RequesterId).HasColumnName("requesterId");
            entity.Property(e => e.Sessions)
                .HasDefaultValue(1)
                .HasColumnName("sessions");
            entity.Property(e => e.Situation)
                .HasDefaultValueSql("'Solicitada'::text")
                .HasColumnName("situation");
            entity.Property(e => e.SpecialtyId).HasColumnName("specialtyId");
            entity.Property(e => e.Status)
                .HasDefaultValueSql("'AGUARDANDO'::text")
                .HasColumnName("status");
            entity.Property(e => e.UnifiedInto).HasColumnName("unifiedInto");
            entity.Property(e => e.UpdatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("updatedAt");

            entity.HasOne(d => d.Patient).WithMany(p => p.WaitlistEntries)
                .HasForeignKey(d => d.PatientId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("WaitlistEntry_patientId_fkey");
        });

        modelBuilder.Entity<WaitlistNotice>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("WaitlistNotice_pkey");

            entity.ToTable("WaitlistNotice");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CheckedAt)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("checkedAt");
            entity.Property(e => e.CheckedBy).HasColumnName("checkedBy");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("createdAt");
            entity.Property(e => e.EntryId).HasColumnName("entryId");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.StageId).HasColumnName("stageId");
        });

        modelBuilder.Entity<WaitlistSituation>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("WaitlistSituation_pkey");

            entity.ToTable("WaitlistSituation");

            entity.HasIndex(e => e.Name, "WaitlistSituation_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Active)
                .HasDefaultValue(true)
                .HasColumnName("active");
            entity.Property(e => e.Kind)
                .HasDefaultValueSql("'MOVIMENTO'::text")
                .HasColumnName("kind");
            entity.Property(e => e.LimitDays).HasColumnName("limitDays");
            entity.Property(e => e.Name).HasColumnName("name");
            entity.Property(e => e.Notify)
                .HasDefaultValue(true)
                .HasColumnName("notify");
            entity.Property(e => e.Roles).HasColumnName("roles");
        });

        modelBuilder.Entity<WaitlistStage>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("WaitlistStage_pkey");

            entity.ToTable("WaitlistStage");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("at");
            entity.Property(e => e.Condition).HasColumnName("condition");
            entity.Property(e => e.EntryId).HasColumnName("entryId");
            entity.Property(e => e.Justification).HasColumnName("justification");
            entity.Property(e => e.Observation).HasColumnName("observation");
            entity.Property(e => e.Priority)
                .HasDefaultValue(3)
                .HasColumnName("priority");
            entity.Property(e => e.PriorityLevel).HasColumnName("priorityLevel");
            entity.Property(e => e.Responsible).HasColumnName("responsible");
            entity.Property(e => e.Situation).HasColumnName("situation");

            entity.HasOne(d => d.Entry).WithMany(p => p.WaitlistStages)
                .HasForeignKey(d => d.EntryId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("WaitlistStage_entryId_fkey");
        });

        modelBuilder.Entity<ZoonosisRecord>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ZoonosisRecord_pkey");

            entity.ToTable("ZoonosisRecord");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Date)
                .HasColumnType("timestamp(3) without time zone")
                .HasColumnName("date");
            entity.Property(e => e.Lat).HasColumnName("lat");
            entity.Property(e => e.Lng).HasColumnName("lng");
            entity.Property(e => e.Notes).HasColumnName("notes");
            entity.Property(e => e.PropertyId).HasColumnName("propertyId");
            entity.Property(e => e.Qty)
                .HasDefaultValue(1)
                .HasColumnName("qty");
            entity.Property(e => e.TypeId).HasColumnName("typeId");
        });

        modelBuilder.Entity<ZoonosisType>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ZoonosisType_pkey");

            entity.ToTable("ZoonosisType");

            entity.HasIndex(e => e.Name, "ZoonosisType_name_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Kind).HasColumnName("kind");
            entity.Property(e => e.Marker).HasColumnName("marker");
            entity.Property(e => e.Name).HasColumnName("name");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
