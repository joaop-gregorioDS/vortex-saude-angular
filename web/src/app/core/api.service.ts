import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { EncounterRow, PanelPublic, ProntoConfig, ProntoQueue, DupResult, PatientDetail, PatientPage, QueueDetail, QueueRow, QueueSummary, Situation, AgendaDetail, AgendaRow, BmpoRow, ChartData, Competence, DashboardInfo, Group, Item, Leftover, Lot, Overview, PatientHit, Ref, RequisitionRow, RequisitionView, SlotRule, SupplyRow, Validation, Voucher } from './models';

type Q = Record<string, string | number | undefined | null>;
const params = (q: Q = {}) => { let p = new HttpParams(); for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== '') p = p.set(k, String(v)); return p; };

/** Cliente tipado da API REST (todas as chamadas devolvem Promises para uso com async/await e signals). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private get = <T>(url: string, q?: Q) => firstValueFrom(this.http.get<T>(`/api${url}`, { params: params(q) }));
  private post = <T>(url: string, body: unknown = {}) => firstValueFrom(this.http.post<T>(`/api${url}`, body));
  private del = <T>(url: string) => firstValueFrom(this.http.delete<T>(`/api${url}`));

  health = () => this.get<{ ok: boolean; readOnly: boolean }>('/health');
  ref = () => this.get<Ref>('/ref');
  patients = (q: string) => this.get<PatientHit[]>('/patients', { q });

  // Agendamento
  agendas = (q: Q) => this.get<AgendaRow[]>('/agenda/agendas', q);
  agenda = (id: string) => this.get<AgendaDetail>(`/agenda/agendas/${id}`);
  validate = (b: unknown) => this.post<Validation>('/agenda/validate', b);
  book = (b: unknown) => this.post<{ appointment: { id: string; notes: string }; warns: string[]; needsAuth: boolean }>('/agenda/book', b);
  cancel = (id: string, reason: string) => this.post(`/agenda/appointments/${id}/cancel`, { reason });
  setStatus = (id: string, status: string) => this.post(`/agenda/appointments/${id}/status`, { status });
  voucher = (id: string) => this.get<Voucher>(`/agenda/appointments/${id}/voucher`);
  leftovers = (q: Q) => this.get<Leftover[]>('/agenda/leftovers', q);
  rules = (agendaId: string) => this.get<SlotRule[]>(`/agenda/agendas/${agendaId}/rules`);
  addRule = (agendaId: string, b: unknown) => this.post(`/agenda/agendas/${agendaId}/rules`, b);
  removeRule = (id: string) => this.del(`/agenda/rules/${id}`);
  reasons = () => this.get<{ id: string; name: string; active: boolean }[]>('/agenda/reasons');
  groups = () => this.get<Group[]>('/agenda/groups');
  addGroup = (name: string) => this.post('/agenda/groups', { name });
  groupMembers = (id: string) => this.get<{ patientId: string; name: string }[]>(`/agenda/groups/${id}/members`);
  addGroupMember = (id: string, patientId: string) => this.post(`/agenda/groups/${id}/members`, { patientId });
  bookGroup = (id: string, agendaId: string) => this.post<{ appointmentIds: string[] }>(`/agenda/groups/${id}/book`, { agendaId });
  history = (patientId: string) => this.get<{ appointments: { id: string; date: string; time: string; status: string; specialty: string; professional: string; voucher: boolean }[] }>('/agenda/appointments', { patientId });

  // Medicamentos
  overview = () => this.get<Overview>('/farmacia/overview');
  items = () => this.get<Item[]>('/farmacia/items');
  lots = (q: Q) => this.get<Lot[]>('/farmacia/lots', q);
  dispense = (b: unknown) => this.post<{ message: string; warn: string | null }>('/farmacia/dispense', b);
  entry = (b: unknown) => this.post('/farmacia/entries', b);
  requisitions = () => this.get<RequisitionRow[]>('/farmacia/requisitions');
  requisition = (id: string) => this.get<RequisitionView>(`/farmacia/requisitions/${id}`);
  createRequisition = (b: unknown) => this.post('/farmacia/requisitions', b);
  serveRequisition = (id: string) => this.post<{ status: string }>(`/farmacia/requisitions/${id}/serve`);
  competences = () => this.get<Competence[]>('/farmacia/competences');
  closeCompetence = (month: string) => this.post('/farmacia/competences/close', { month });
  openCompetence = (month: string) => this.post('/farmacia/competences/open', { month });
  supply = (q: Q) => this.get<{ rows: SupplyRow[] }>('/farmacia/reports/supply', q);
  bmpo = (q: Q) => this.get<BmpoRow[]>('/farmacia/reports/bmpo', q);
  rmnra = (mes: string) => this.get<{ rows: { date: string; notification: string; patient: string; item: string; list: string; qty: number }[]; totals: { item: string; qty: number }[] }>('/farmacia/reports/rmnra', { mes });
  livro = (itemId: string, q: Q) => this.get<{ item: string; list: string; initial: number; final: number; entries: { date: string; kind: string; document: string; patient: string; entry: number; output: number; balance: number }[] }>(`/farmacia/reports/livro/${itemId}`, q);
  suggestPurchase = (unitId: string) => this.get<{ itemId: string; item: string; balance: number; min: number; qty: number }[]>('/farmacia/purchase/suggest', { unitId });

  // Pacientes
  patientList = (q: Q) => this.get<PatientPage>('/pacientes', q);
  patient = (id: string) => this.get<PatientDetail>(`/pacientes/${id}`);
  checkPatient = (b: unknown) => this.post<DupResult>('/pacientes/verificar', b);
  createPatient = (b: unknown) => this.post<{ id: string }>('/pacientes', b);
  updatePatient = (id: string, b: unknown) => firstValueFrom(this.http.put(`/api/pacientes/${id}`, b));
  inactivatePatient = (id: string, reason: string) => this.post(`/pacientes/${id}/inativar`, { reason });

  // Regulação
  queueSummary = () => this.get<QueueSummary>('/regulacao/resumo');
  situations = () => this.get<Situation[]>('/regulacao/situacoes');
  queue = (q: Q) => this.get<QueueRow[]>('/regulacao/fila', q);
  queueEntry = (id: string) => this.get<QueueDetail>(`/regulacao/fila/${id}`);
  enroll = (b: unknown) => this.post<{ id: string; priority: number }>('/regulacao/inscricoes', b);
  moveStage = (id: string, b: unknown) => this.post(`/regulacao/fila/${id}/etapas`, b);
  queueAgendas = (id: string) => this.get<{ id: string; date: string; professional: string; free: number }[]>(`/regulacao/fila/${id}/agendas`);
  scheduleEntry = (id: string, agendaId: string, time: string) => this.post<{ appointmentId: string }>(`/regulacao/fila/${id}/agendar`, { agendaId, time });
  criteria = () => this.get<string[]>('/regulacao/criterios');
  setCriterion = (id: string, criterion: string | null) => this.post(`/regulacao/fila/${id}/criterio`, { criterion });

  // Pronto Atendimento e painel
  prontoQueue = () => this.get<ProntoQueue>('/pronto/fila');
  prontoConfig = () => this.get<ProntoConfig>('/pronto/config');
  prontoReceive = (b: unknown) => this.post<{ id: string }>('/pronto/recepcao', b);
  prontoTriage = (id: string, b: unknown) => this.post<{ risk: string }>(`/pronto/${id}/triagem`, b);
  prontoCall = (id: string, b: unknown) => this.post(`/pronto/${id}/chamar`, b);
  prontoStart = (id: string) => this.post(`/pronto/${id}/iniciar`);
  prontoFinish = (id: string, b: unknown) => this.post(`/pronto/${id}/finalizar`, b);
  panel = () => this.get<PanelPublic>('/painel/publico');

  // Dashboards
  dashboards = () => this.get<{ dashboards: DashboardInfo[] }>('/dashboards');
  charts = (id: string, q: Q) => this.get<{ title: string; charts: ChartData[] }>(`/dashboards/${id}/charts`, q);
}
