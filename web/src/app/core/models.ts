export interface User { id: string; name: string; role: string; unitId: string | null }
export interface Session { token: string; user: User; modules: string[] }
export interface Unit { id: string; name: string; type: string }
export interface Option { id: string; name: string }
export interface Professional extends Option { specialtyId: string | null; unitId: string | null }
export interface Procedure { code: string; name: string; kind: string; value: number }
export interface Ref { units: Unit[]; specialties: Option[]; professionals: Professional[]; procedures: Procedure[] }
export interface PatientHit { id: string; name: string; birthDate: string; sex: string; cpf: string | null; cns: string | null }

export interface AgendaRow { id: string; date: string; startTime: string; intervalMin: number; slots: number; reserved: number; used: number; free: number; professional: string; specialty: string; unit: string; room: string | null; status: string; holiday: string | null }
export type SlotState = 'LIVRE' | 'OCUPADO' | 'RESERVADO' | 'RESERVA_TECNICA' | 'BLOQUEADO';
export interface Slot { time: string; state: SlotState; reserve: string | null; appointment: { id: string; patient: string; patientId: string; status: string; protocol: string | null; auto: boolean; userGroupId: string | null } | null }
export interface SlotRule { id: string; time: string | null; turn: string | null; reasonId: string | null; procedureCodes: string | null; access: string; roles: string | null; originUnits: string | null }
export interface AgendaDetail { id: string; date: string; startTime: string; intervalMin: number; professional: string; specialty: string; unit: string; unitId: string; room: string | null; status: string; obs: string | null; allowEncaixe: boolean; holiday: string | null; block: { reason: string; timeFrom: string | null; timeTo: string | null } | null; slots: Slot[]; encaixes: { id: string; time: string; patient: string; auth: string }[]; rules: SlotRule[]; capacity: unknown }
export interface Validation { ok: boolean; blocks: string[]; warns: string[] }
export interface Voucher { appointmentId: string; protocol: string; code: string | null; svg: string | null; patient: string; cns: string | null; date: string; time: string; specialty: string | null; professional: string | null; unit: string | null; room: string | null; obs: string | null; orientations: { source: string; text: string }[]; group: string | null; auto: boolean }
export interface Leftover { agendaId: string; date: string; unit: string; specialty: string; professional: string; room: string | null; free: number; times: string[] }
export interface Group { id: string; name: string; active: boolean; members: number }

export interface Overview { items: number; lots: number; soonCount: number; expiredCount: number; lowCount: number; soon: { id: string; item: string; unit: string; lot: string; expiry: string; qty: number }[]; low: { item: string; itemId: string; unit: string; unitId: string; qty: number; min: number }[] }
export interface Item { id: string; name: string; kind: string; groupName: string | null; activeIngredient: string | null; controlled: boolean; list344: string | null; minStock: number }
export interface Lot { id: string; item: string; itemId: string; unit: string; unitId: string; lot: string; expiry: string; qty: number; cost: number; blocked: boolean }
export interface RequisitionRow { id: string; number: string; from: string; to: string; status: string; lines: number; createdAt: string }
export interface RequisitionView { id: string; number: string; status: string; from: string; to: string; lines: { lineId: string; item: string; qty: number; servedQty: number; note: string | null; destBalance: number; enough: boolean; pending: { number: string; qty: number; expectedDate: string | null }[] }[] }
export interface SupplyRow { itemId: string; unitId: string; item: string; unit: string; balance: number; consumption: number; daily: number; coverageDays: number | null }
export interface BmpoRow { item: string; list: string; initial: number; entries: number; outputs: number; losses: number; final: number }
export interface Competence { id: string; month: string; status: string; closedAt: string | null }

export interface DashboardInfo { id: string; title: string; menu: string; charts: number }
export interface ChartData { id: string; title: string; kind: 'bars' | 'columns' | 'pie' | 'line' | 'value'; labels: string[]; series: { name: string; values: number[] }[]; total: number; unit?: string; summary: string; error?: string }
