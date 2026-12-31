using VortexSaude.Api.Common;

// Valores padrão do modelo aplicados já na criação do objeto (o Prisma preenchia no cliente).
// Sem isso, o EF Core gravaria false/0 em colunas cujo padrão no banco é true ou outro número.
namespace VortexSaude.Api.Data.Entities;

public partial class AccessProtocol { public AccessProtocol() { Active = true; Kind = "CONSULTA"; } }
public partial class AddressHistory { public AddressHistory() { At = Format.Now; } }
public partial class AedesSample { public AedesSample() { AnalyzedAt = Format.Now; } }
public partial class AgePriorityRule { public AgePriorityRule() { Active = true; Priority = 2; } }
public partial class AgendaBlock { public AgendaBlock() { CreatedAt = Format.Now; } }
public partial class Agendum { public Agendum() { AllowEncaixe = true; IntervalMin = 20; SlotType = "CONSULTA"; Slots = 12; Status = "ATIVA"; } }
public partial class Agreement { public Agreement() { Active = true; } }
public partial class AmbRequest { public AmbRequest() { OpenedAt = Format.Now; Status = "PENDENTE"; } }
public partial class AmbStep { public AmbStep() { StartedAt = Format.Now; } }
public partial class Ambulance { public Ambulance() { Status = "DISPONIVEL"; } }
public partial class ApacLaudo { public ApacLaudo() { Data = "{}"; } }
public partial class ApacProcedure { public ApacProcedure() { Cities = ""; } }
public partial class ApacStatusDef { public ApacStatusDef() { Kind = "TRAMITE"; } }
public partial class Appointment { public Appointment() { CreatedAt = Format.Now; EncaixeAuth = "NAO_EXIGIDA"; Kind = "CONSULTA"; Priority = 3; Qty = 1; Span = 1; Status = "AGENDADO"; } }
public partial class AppointmentEvent { public AppointmentEvent() { At = Format.Now; } }
public partial class ApsExportBatch { public ApsExportBatch() { CreatedAt = Format.Now; Version = 1; } }
public partial class Area { public Area() { Active = true; } }
public partial class Attachment { public Attachment() { At = Format.Now; } }
public partial class AttachmentLink { public AttachmentLink() { At = Format.Now; } }
public partial class AttachmentRule { public AttachmentRule() { Required = true; } }
public partial class AuditLog { public AuditLog() { At = Format.Now; } }
public partial class AutoSchedRule { public AutoSchedRule() { Access = "AMBOS"; Active = true; } }
public partial class AutoScheduleLog { public AutoScheduleLog() { At = Format.Now; } }
public partial class BillingInvoice { public BillingInvoice() { At = Format.Now; Kind = "PRESTADOR"; Status = "RASCUNHO"; } }
public partial class BlockAssignment { public BlockAssignment() { Since = Format.Now; } }
public partial class CancerRequest { public CancerRequest() { Anamnese = "{}"; RequestedAt = Format.Now; Status = "SOLICITADO"; } }
public partial class CancerResult { public CancerResult() { Data = "{}"; } }
public partial class CareTeam { public CareTeam() { Active = true; } }
public partial class ClinicalAlert { public ClinicalAlert() { Active = true; CreatedAt = Format.Now; } }
public partial class ClinicalRecord { public ClinicalRecord() { CreatedAt = Format.Now; RecordedAt = Format.Now; Status = "ATIVO"; } }
public partial class CnesImport { public CnesImport() { At = Format.Now; } }
public partial class Complaint { public Complaint() { Data = "{}"; ReceivedAt = Format.Now; Status = "ABERTA"; } }
public partial class ComplaintFollowUp { public ComplaintFollowUp() { At = Format.Now; } }
public partial class Contract { public Contract() { Status = "VIGENTE"; } }
public partial class ContractAddendum { public ContractAddendum() { At = Format.Now; } }
public partial class ContractUsage { public ContractUsage() { Performed = true; Source = "SISTEMA"; } }
public partial class CostCenter { public CostCenter() { Active = true; } }
public partial class CustomField { public CustomField() { Active = true; Type = "TEXT"; } }
public partial class DentalEntry { public DentalEntry() { CreatedAt = Format.Now; Status = "PROGRAMADO"; } }
public partial class DentalProcSetting { public DentalProcSetting() { Active = true; Dentition = "AMBAS"; } }
public partial class DrugInteraction { public DrugInteraction() { Severity = "MODERADA"; } }
public partial class Dwelling { public Dwelling() { Active = true; CreatedAt = Format.Now; Energy = true; Kind = "DOMICILIO"; } }
public partial class Employee { public Employee() { Active = true; Role = "MOTORISTA"; } }
public partial class Encounter { public Encounter() { ArrivedAt = Format.Now; Status = "AGUARDANDO"; Type = "CONSULTA"; } }
public partial class EncounterProcedure { public EncounterProcedure() { At = Format.Now; Qty = 1; } }
public partial class EstabDocument { public EstabDocument() { At = Format.Now; } }
public partial class Establishment { public Establishment() { Active = true; CreatedAt = Format.Now; } }
public partial class ExamRequest { public ExamRequest() { CreatedAt = Format.Now; Status = "SOLICITADO"; } }
public partial class ExpenseType { public ExpenseType() { GroupName = "Outras"; Kind = "DESPESA"; } }
public partial class ExportLog { public ExportLog() { At = Format.Now; } }
public partial class Family { public Family() { Active = true; CreatedAt = Format.Now; } }
public partial class FamilyEvent { public FamilyEvent() { At = Format.Now; } }
public partial class FamilyMember { public FamilyMember() { Kinship = "OUTRO"; Since = Format.Now; } }
public partial class FleetVehicle { public FleetVehicle() { Active = true; } }
public partial class Form { public Form() { Active = true; CreatedAt = Format.Now; } }
public partial class FormQuestion { public FormQuestion() { Type = "TEXT"; } }
public partial class FormResponse { public FormResponse() { At = Format.Now; } }
public partial class FpoPlan { public FpoPlan() { Complexity = "AB"; } }
public partial class FuelEntry { public FuelEntry() { FuelType = "DIESEL"; } }
public partial class Habitese { public Habitese() { IssuedAt = Format.Now; } }
public partial class Holiday { public Holiday() { Scope = "AMBOS"; } }
public partial class HomeVisit { public HomeVisit() { Device = "WEB"; } }
public partial class IndicatorEntry { public IndicatorEntry() { At = Format.Now; } }
public partial class Inspection { public Inspection() { Data = "{}"; Kind = "AEDES"; } }
public partial class InspectionPhoto { public InspectionPhoto() { TakenAt = Format.Now; } }
public partial class InvoicePayment { public InvoicePayment() { At = Format.Now; } }
public partial class Item { public Item() { Kind = "MEDICAMENTO"; MinStock = 10; UnitMeasure = "UN"; } }
public partial class Kit { public Kit() { Active = true; } }
public partial class LabSample { public LabSample() { CreatedAt = Format.Now; Status = "SOLICITADA"; } }
public partial class LimitHistory { public LimitHistory() { At = Format.Now; } }
public partial class LoginLog { public LoginLog() { At = Format.Now; } }
public partial class Manufacturer { public Manufacturer() { Active = true; } }
public partial class Message { public Message() { At = Format.Now; } }
public partial class Microarea { public Microarea() { Active = true; } }
public partial class MicroareaMember { public MicroareaMember() { Role = "ACS"; Since = Format.Now; } }
public partial class ModuleRecord { public ModuleRecord() { At = Format.Now; Status = "ABERTO"; } }
public partial class MsgLog { public MsgLog() { CreatedAt = Format.Now; Direction = "OUT"; Status = "AGENDADA"; } }
public partial class MsgProvider { public MsgProvider() { Active = true; Config = "{}"; Priority = 1; } }
public partial class MsgRecipient { public MsgRecipient() { CidPrefixes = ""; } }
public partial class MsgRule { public MsgRule() { Active = true; CancelCodes = "2"; CancelListCodes = "3"; CancelReason = "Cancelado pelo paciente por mensagem"; Cbos = ""; ConfirmCodes = "1"; Exams = ""; Professionals = ""; Specialties = ""; Units = ""; } }
public partial class NotifFollowUp { public NotifFollowUp() { At = Format.Now; Kind = "ACOMPANHAMENTO"; } }
public partial class NotifTest { public NotifTest() { Source = "MANUAL"; } }
public partial class Notification { public Notification() { CreatedAt = Format.Now; Status = "EM_INVESTIGACAO"; } }
public partial class OmbCase { public OmbCase() { CreatedAt = Format.Now; Priority = "MEDIA"; Status = "ABERTA"; } }
public partial class OmbQuestion { public OmbQuestion() { Active = true; Position = 1; Required = true; } }
public partial class OmbStep { public OmbStep() { CreatedAt = Format.Now; } }
public partial class Ombudsman { public Ombudsman() { At = Format.Now; Status = "ABERTA"; } }
public partial class PanelCall { public PanelCall() { CalledAt = Format.Now; } }
public partial class Patient { public Patient() { Active = true; CreatedAt = Format.Now; Nationality = "Brasileira"; } }
public partial class PatientMerge { public PatientMerge() { At = Format.Now; } }
public partial class PatientNote { public PatientNote() { At = Format.Now; } }
public partial class Pet { public Pet() { Status = "VIVO"; } }
public partial class Ppi { public Ppi() { Status = "ATIVO"; } }
public partial class PpiAggregate { public PpiAggregate() { Status = "ATIVO"; } }
public partial class Pregnancy { public Pregnancy() { Risk = "HABITUAL"; } }
public partial class Prescription { public Prescription() { CreatedAt = Format.Now; } }
public partial class Procedure { public Procedure() { Kind = "CONSULTA"; } }
public partial class ProfCertificate { public ProfCertificate() { Active = true; RegisteredAt = Format.Now; } }
public partial class ProfIndicator { public ProfIndicator() { Mode = "MANUAL"; Unit = "un"; } }
public partial class Professional { public Professional() { Active = true; } }
public partial class Program { public Program() { Active = true; Level = "MUNICIPAL"; } }
public partial class ProgramEnrollment { public ProgramEnrollment() { Data = "{}"; } }
public partial class ProgramVisit { public ProgramVisit() { Data = "{}"; Stage = "RECEPCAO"; } }
public partial class Property { public Property() { Active = true; } }
public partial class ProtocolPosition { public ProtocolPosition() { Priority = 3; } }
public partial class ProtocolQuestion { public ProtocolQuestion() { Required = true; Type = "TEXTO"; } }
public partial class PurchaseRequest { public PurchaseRequest() { CreatedAt = Format.Now; Status = "ABERTA"; } }
public partial class Quotum { public Quotum() { Status = "ATIVA"; } }
public partial class ReasonDef { public ReasonDef() { Active = true; } }
public partial class Recommendation { public Recommendation() { Kind = "CONSULTA"; } }
public partial class ReportGroup { public ReportGroup() { Icon = "folder"; } }
public partial class ReportSource { public ReportSource() { Active = true; CreatedAt = Format.Now; } }
public partial class Requirement { public Requirement() { Status = "PLANEJADO"; } }
public partial class ReserveReason { public ReserveReason() { Active = true; Color = "#E11D48"; } }
public partial class RiskProtocol { public RiskProtocol() { Active = true; DefaultLevel = 5; } }
public partial class Room { public Room() { Active = true; Kind = "AMBULATORIO"; } }
public partial class SampleStep { public SampleStep() { At = Format.Now; } }
public partial class SanitaryLicense { public SanitaryLicense() { Status = "VIGENTE"; } }
public partial class SchedRequest { public SchedRequest() { CreatedAt = Format.Now; Status = "ABERTA"; } }
public partial class ScheduleRecommendation { public ScheduleRecommendation() { Active = true; } }
public partial class Session { public Session() { CreatedAt = Format.Now; LastActivity = Format.Now; } }
public partial class SigtapImport { public SigtapImport() { At = Format.Now; } }
public partial class SlotRule { public SlotRule() { Access = "AMBOS"; } }
public partial class SocialBenefit { public SocialBenefit() { Active = true; Kind = "OUTRO"; } }
public partial class SocialService { public SocialService() { Extra = "{}"; Qty = 1; Status = "ATIVO"; } }
public partial class SpendLimit { public SpendLimit() { GroupName = ""; Status = "ATIVO"; } }
public partial class StockCompetence { public StockCompetence() { Status = "ABERTA"; } }
public partial class StockMovement { public StockMovement() { At = Format.Now; } }
public partial class StockRequisition { public StockRequisition() { CreatedAt = Format.Now; Status = "PENDENTE"; } }
public partial class Team { public Team() { Active = true; Kind = "ESF"; } }
public partial class TeamMember { public TeamMember() { Since = Format.Now; } }
public partial class TfdProcess { public TfdProcess() { Status = "REQUERIDO"; } }
public partial class TransportRoute { public TransportRoute() { Active = true; } }
public partial class Trip { public Trip() { Status = "PLANEJADA"; } }
public partial class TripBooking { public TripBooking() { CreatedAt = Format.Now; Status = "AGENDADO"; } }
public partial class TripExpense { public TripExpense() { At = Format.Now; } }
public partial class TrustAnchor { public TrustAnchor() { Active = true; AddedAt = Format.Now; } }
public partial class Unit { public Unit() { BillsBpa = true; ControlsContracts = true; PriorityEnabled = true; } }
public partial class UnitSector { public UnitSector() { Active = true; } }
public partial class User { public User() { Active = true; CreatedAt = Format.Now; PasswordChangedAt = Format.Now; PasswordExpiresDays = 90; } }
public partial class UserGroup { public UserGroup() { Active = true; } }
public partial class Vaccine { public Vaccine() { Doses = 1; } }
public partial class VaccineApplication { public VaccineApplication() { Date = Format.Now; } }
public partial class Vehicle { public Vehicle() { Active = true; } }
public partial class VisaTask { public VisaTask() { CreatedAt = Format.Now; Data = "{}"; Status = "ABERTA"; } }
public partial class VisitPlan { public VisitPlan() { Target = 1; } }
public partial class VisitReason { public VisitReason() { Active = true; } }
public partial class WaitlistEntry { public WaitlistEntry() { AccessVia = "SOLICITANTE"; Kind = "CONSULTA"; LaudoType = "NENHUM"; Priority = 3; RequestedAt = Format.Now; Sessions = 1; Situation = "Solicitada"; Status = "AGUARDANDO"; UpdatedAt = Format.Now; } }
public partial class WaitlistNotice { public WaitlistNotice() { CreatedAt = Format.Now; } }
public partial class WaitlistSituation { public WaitlistSituation() { Active = true; Kind = "MOVIMENTO"; Notify = true; } }
public partial class WaitlistStage { public WaitlistStage() { At = Format.Now; Priority = 3; } }
public partial class ZoonosisRecord { public ZoonosisRecord() { Qty = 1; } }
