import { db } from "./db";
import { slotTimes, coveredTimes } from "./scheduling";
import { holidayFor, quotaView } from "./agendaCore";

/**
 * Horários, capacidade e disponibilidade financeira da agenda (onda 24):
 * geração de agendas por período/dias da semana/turnos com alerta de conflito e impacto de feriados, cópia de período,
 * capacidade por turno, relação de agendados por horário e consulta de cotas, limites de gastos, contratos e PPI.
 */

type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });
const noon = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toMin = (t: string) => { const m = /^(\d{2}):(\d{2})$/.exec(t); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN; };
const ACTIVE = ["AGENDADO", "CONFIRMADO", "ATENDIDO"];

/* ------------------------------ geração de agendas ------------------------------ */
export type Shift = { start: string; end: string; slots?: number; intervalMin?: number };
export type GenInput = { professionalId: string; specialtyId: string; unitId: string; from: Date; to: Date; weekdays: number[]; shifts: Shift[]; slotType?: string; reserved?: number; allowEncaixe?: boolean; room?: string; obs?: string; restrictOrigin?: string; restrictRoles?: string; skipHolidays?: boolean };
export const turnOf = (time: string) => (toMin(time) < 12 * 60 ? "Manhã" : toMin(time) < 18 * 60 ? "Tarde" : "Noite");

/** Conflito: mesmo profissional com horários sobrepostos no mesmo dia (agenda ativa). */
async function overlapping(professionalId: string, date: Date, startMin: number, endMin: number) {
  const day = noon(date); const from = new Date(day.getFullYear(), day.getMonth(), day.getDate()), to = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  const as = await db.agenda.findMany({ where: { professionalId, status: "ATIVA", date: { gte: from, lt: to } } });
  return as.find((a) => { const s = toMin(a.startTime); return startMin < s + a.slots * a.intervalMin && endMin > s; }) ?? null;
}

/** Cria agendas por período, dias da semana e turnos (quantidade ou tempo por turno), alertando conflitos e o impacto de feriados. */
export async function generateAgendas(o: GenInput) {
  if (!(await db.professional.findUnique({ where: { id: o.professionalId } }))) return fail("Profissional inexistente."); if (!(await db.specialty.findUnique({ where: { id: o.specialtyId } }))) return fail("Especialidade inexistente."); if (!(await db.unit.findUnique({ where: { id: o.unitId } }))) return fail("Unidade inexistente.");
  if (o.to < o.from) return fail("O período final deve ser igual ou posterior ao inicial."); if ((noon(o.to).getTime() - noon(o.from).getTime()) / 86_400_000 > 366) return fail("O período não pode passar de 366 dias.");
  if (!o.weekdays.length || o.weekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return fail("Informe os dias da semana (0 = domingo … 6 = sábado)."); if (!o.shifts.length) return fail("Informe ao menos um turno de atendimento.");
  const plan: { start: string; startMin: number; slots: number; interval: number }[] = [];
  for (const [i, s] of o.shifts.entries()) {
    const a = toMin(s.start), b = toMin(s.end); if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return fail(`Turno ${i + 1}: horários inválidos (use HH:MM e término após o início).`);
    let slots: number, interval: number;
    if (s.slots != null) { if (!Number.isInteger(s.slots) || s.slots < 1) return fail(`Turno ${i + 1}: quantidade de vagas inválida.`); slots = s.slots; interval = Math.floor((b - a) / slots); if (interval < 5) return fail(`Turno ${i + 1}: a quantidade de vagas deixa menos de 5 minutos por atendimento.`); }
    else { if (!s.intervalMin || !Number.isInteger(s.intervalMin) || s.intervalMin < 5) return fail(`Turno ${i + 1}: informe a quantidade de vagas ou o tempo de atendimento (mínimo 5 minutos).`); interval = s.intervalMin; slots = Math.floor((b - a) / interval); if (slots < 1) return fail(`Turno ${i + 1}: o tempo de atendimento não cabe no turno.`); }
    plan.push({ start: s.start, startMin: a, slots, interval });
  }
  const sorted = [...plan].sort((x, y) => x.startMin - y.startMin); for (let i = 1; i < sorted.length; i++) if (sorted[i].startMin < sorted[i - 1].startMin + sorted[i - 1].slots * sorted[i - 1].interval) return fail("Os turnos informados se sobrepõem.");
  if ((o.reserved ?? 0) < 0) return fail("Reserva técnica inválida.");
  const created: { id: string; date: Date; startTime: string; slots: number }[] = [], conflicts: { date: string; start: string; withAgendaId: string }[] = [], holidays: { date: string; description: string; vagas: number; created: boolean }[] = [];
  for (let d = noon(o.from); d <= noon(o.to); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)) {
    if (!o.weekdays.includes(d.getDay())) continue; const h = await holidayFor(d, o.unitId, "AGENDAMENTO", false);
    if (h) { holidays.push({ date: ymd(d), description: h.description, vagas: plan.reduce((s, p) => s + p.slots, 0), created: !o.skipHolidays }); if (o.skipHolidays) continue; }
    for (const p of plan) {
      const c = await overlapping(o.professionalId, d, p.startMin, p.startMin + p.slots * p.interval); if (c) { conflicts.push({ date: ymd(d), start: p.start, withAgendaId: c.id }); continue; }
      const a = await db.agenda.create({ data: { professionalId: o.professionalId, specialtyId: o.specialtyId, unitId: o.unitId, date: d, startTime: p.start, intervalMin: p.interval, slots: p.slots, reserved: o.reserved ?? 0, slotType: o.slotType ?? "CONSULTA", allowEncaixe: o.allowEncaixe ?? true, room: o.room ?? null, obs: o.obs ?? null, restrictOrigin: o.restrictOrigin ?? null, restrictRoles: o.restrictRoles ?? null } });
      created.push({ id: a.id, date: a.date, startTime: a.startTime, slots: a.slots });
    }
  }
  return { ok: true as const, created, conflicts, holidays };
}

/** Copia os horários de um período para outro (deslocado em dias), sem agendamentos, alertando conflitos. */
export async function copyPeriod(o: { from: Date; to: Date; offsetDays: number; professionalId?: string; unitId?: string }) {
  if (o.to < o.from) return fail("O período final deve ser igual ou posterior ao inicial."); if (!Number.isInteger(o.offsetDays) || o.offsetDays === 0) return fail("Informe o deslocamento em dias (diferente de zero).");
  const src = await db.agenda.findMany({ where: { date: { gte: new Date(o.from.getFullYear(), o.from.getMonth(), o.from.getDate()), lt: new Date(o.to.getFullYear(), o.to.getMonth(), o.to.getDate() + 1) }, status: "ATIVA", ...(o.professionalId ? { professionalId: o.professionalId } : {}), ...(o.unitId ? { unitId: o.unitId } : {}) }, orderBy: { date: "asc" } });
  if (!src.length) return fail("Não há horários no período de origem."); const created: string[] = [], conflicts: { date: string; start: string }[] = [];
  for (const a of src) {
    const nd = new Date(noon(a.date).getTime() + o.offsetDays * 86_400_000); const nd2 = noon(nd); const s = toMin(a.startTime);
    if (await overlapping(a.professionalId, nd2, s, s + a.slots * a.intervalMin)) { conflicts.push({ date: ymd(nd2), start: a.startTime }); continue; }
    const { id: _id, ...rest } = a; void _id; created.push((await db.agenda.create({ data: { ...rest, date: nd2 } })).id);
  }
  return { ok: true as const, created, conflicts };
}

/* ------------------------------ capacidade e agendados por horário ------------------------------ */
/** Capacidade, utilização e disponibilidade do horário, no total e por turno. */
export async function agendaCapacity(agendaId: string) {
  const a = await db.agenda.findUnique({ where: { id: agendaId }, include: { appointments: true } }); if (!a) return null;
  const times = slotTimes(a.startTime, a.slots, a.intervalMin); const act = a.appointments.filter((x) => x.status !== "CANCELADO"); const covered = coveredTimes(times, act.filter((x) => !x.isEncaixe));
  const capacity = Math.max(0, a.slots - a.reserved), used = Math.min(capacity, covered.size), encaixes = act.filter((x) => x.isEncaixe).length;
  const turns = (["Manhã", "Tarde", "Noite"] as const).map((t) => { const ts = times.filter((x) => turnOf(x) === t); return { turn: t, slots: ts.length, used: ts.filter((x) => covered.has(x)).length, free: ts.filter((x) => !covered.has(x)).length }; }).filter((t) => t.slots > 0);
  return { agendaId, date: a.date, capacity, reserved: a.reserved, used, encaixes, available: Math.max(0, capacity - used), turns };
}
/** Cria (delta > 0) ou exclui (delta < 0) vagas ao fim do horário; só exclui vagas livres. */
export async function adjustSlots(agendaId: string, delta: number) {
  const a = await db.agenda.findUnique({ where: { id: agendaId }, include: { appointments: true } }); if (!a) return fail("Agenda inexistente."); if (!Number.isInteger(delta) || delta === 0) return fail("Informe a quantidade de vagas (diferente de zero).");
  const n = a.slots + delta; if (n > 200) return fail("A agenda não pode passar de 200 vagas."); if (n < Math.max(1, a.reserved + 1)) return fail("A agenda precisa manter ao menos uma vaga além da reserva técnica.");
  if (delta < 0) { const old = slotTimes(a.startTime, a.slots, a.intervalMin); const removed = old.slice(n); const cov = coveredTimes(old, a.appointments.filter((x) => x.status !== "CANCELADO" && !x.isEncaixe)); if (removed.some((t) => cov.has(t))) return fail("Há agendamentos nas vagas que seriam excluídas."); }
  await db.agenda.update({ where: { id: a.id }, data: { slots: n } }); return { ok: true as const, slots: n };
}
/** Relação de agendados por horário: data/hora, usuário, situação, encaixe e unidade de origem. */
export async function slotRoster(agendaId: string) {
  const a = await db.agenda.findUnique({ where: { id: agendaId }, include: { appointments: { include: { patient: true } }, reserves: { include: { reason: true } } } }); if (!a) return null;
  const units = new Map((await db.unit.findMany()).map((u) => [u.id, u.name])); const times = slotTimes(a.startTime, a.slots, a.intervalMin); const act = a.appointments.filter((x) => x.status !== "CANCELADO"); const cov = coveredTimes(times, act.filter((x) => !x.isEncaixe));
  const all = [...new Set([...times, ...act.map((x) => x.time)])].sort();
  return all.map((t) => { const here = act.filter((x) => x.time === t).sort((x, y) => Number(x.isEncaixe) - Number(y.isEncaixe)); const res = a.reserves.find((r) => r.time === t);
    const entries = here.map((x) => ({ appointmentId: x.id, at: `${ymd(a.date)} ${x.time}`, patient: x.patient.name, status: x.status, isEncaixe: x.isEncaixe, span: x.span, origin: units.get(x.originUnitId ?? "") ?? "Não informada" }));
    const byOrigin: Record<string, number> = {}; for (const e of entries) byOrigin[e.origin] = (byOrigin[e.origin] ?? 0) + 1;
    return { time: t, turn: turnOf(t), state: res ? "RESERVADO" : entries.some((e) => !e.isEncaixe) ? "OCUPADO" : cov.has(t) ? "OCUPADO_POR_VAGA_ESTENDIDA" : "LIVRE", reason: res?.reason.name ?? null, entries, encaixes: entries.filter((e) => e.isEncaixe).length, byOrigin }; });
}
/** Vagas afetadas por feriados nas agendas de um período, com o feriado causador. */
export async function holidayImpact(o: { from: Date; to: Date; unitId?: string }) {
  const as = await db.agenda.findMany({ where: { date: { gte: new Date(o.from.getFullYear(), o.from.getMonth(), o.from.getDate()), lt: new Date(o.to.getFullYear(), o.to.getMonth(), o.to.getDate() + 1) }, status: "ATIVA", ...(o.unitId ? { unitId: o.unitId } : {}) }, include: { appointments: true }, orderBy: { date: "asc" } }); const out: { agendaId: string; date: string; holiday: string; vagas: number; agendados: number }[] = [];
  for (const a of as) { const h = await holidayFor(a.date, a.unitId, "AGENDAMENTO", a.ignoreHoliday); if (h) out.push({ agendaId: a.id, date: ymd(a.date), holiday: h.description, vagas: a.slots - a.reserved, agendados: a.appointments.filter((x) => x.status !== "CANCELADO").length }); }
  return out;
}

/* ------------------------------ disponibilidade financeira ------------------------------ */
export type FundRow = { source: "COTA" | "LIMITE" | "CONTRATO" | "PPI"; label: string; limitQty: number | null; usedQty: number; availQty: number | null; limitValue: number | null; usedValue: number; availValue: number | null; exhausted: boolean };
const r2 = (n: number) => Math.round(n * 100) / 100;
/** Cotas, limite de gastos da origem, contratos e PPI aplicáveis ao procedimento no mês; limite zero = dimensão sem controle. */
export async function fundsAvailability(o: { date: Date; procedureCode: string | null; specialtyId?: string | null; originUnitId?: string | null; qty?: number }) {
  const qty = o.qty ?? 1; const proc = o.procedureCode ? await db.procedure.findUnique({ where: { code: o.procedureCode } }) : null; const pv = proc?.value ?? 0; const y = o.date.getFullYear(), m = o.date.getMonth() + 1, month = `${y}-${String(m).padStart(2, "0")}`; const rows: FundRow[] = [];
  const mk = (source: FundRow["source"], label: string, lq: number, uq: number, lv: number, uv: number): FundRow => { const aq = lq > 0 ? Math.max(0, lq - uq) : null, av = lv > 0 ? r2(Math.max(0, lv - uv)) : null; return { source, label, limitQty: lq > 0 ? lq : null, usedQty: uq, availQty: aq, limitValue: lv > 0 ? lv : null, usedValue: r2(uv), availValue: av, exhausted: (aq != null && aq < qty) || (av != null && av < pv * qty - 1e-9) }; };
  if (o.specialtyId) for (const q of await db.quota.findMany({ where: { specialtyId: o.specialtyId, month, status: "ATIVA", ...(o.originUnitId ? { originUnit: o.originUnitId } : {}) } })) { const v = quotaView(q); rows.push(mk("COTA", q.label ?? "Cota mensal", v.limitQty, v.usedQty, v.limitValue, v.usedValue)); }
  if (o.originUnitId) for (const l of await db.spendLimit.findMany({ where: { unitId: o.originUnitId, year: y, month: m, status: "ATIVO" } })) rows.push(mk("LIMITE", `Limite de gastos${l.groupName ? ` — ${l.groupName}` : ""}`, l.qtyLimit + l.extraQty, l.usedQty, l.valueLimit + l.extraValue, l.usedValue));
  if (o.procedureCode) {
    const items = await db.contractItem.findMany({ where: { code: o.procedureCode } }); for (const it of items) { const c = await db.contract.findUnique({ where: { id: it.contractId } }); if (!c || c.status !== "VIGENTE" || (c.validUntil && c.validUntil < o.date)) continue; rows.push(mk("CONTRATO", `Contrato ${c.provider}`, c.limitQty, c.usedQty, c.limitValue, c.usedValue)); }
    const aggs = (await db.ppiAggregate.findMany({ where: { status: "ATIVO" } })).filter((a) => a.codes.split(",").map((x) => x.trim()).includes(o.procedureCode!)).map((a) => a.id);
    for (const p of await db.ppi.findMany({ where: { year: y, month: m, status: "ATIVO", OR: [{ procedureCode: o.procedureCode }, { aggregateId: { in: aggs } }] } })) { if (p.unitId && o.originUnitId && p.unitId !== o.originUnitId) continue; rows.push(mk("PPI", `PPI ${p.destCity}`, p.qty + p.extraQty, p.usedQty, p.value + p.extraValue, p.usedValue)); }
  }
  return { procedureValue: pv, rows, exhausted: rows.filter((r) => r.exhausted) };
}
export const sameDay = (a: Date, b: Date) => ymd(a) === ymd(b);
export { ACTIVE };
