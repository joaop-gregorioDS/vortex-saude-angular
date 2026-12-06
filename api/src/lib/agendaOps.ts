import { randomInt } from "node:crypto";
import { db, getSetting, getSettingNum } from "./db";
import { slotTimes, coveredTimes } from "./scheduling";
import * as core from "./agendaCore";

/**
 * Agendamento — 2ª parte (onda 25): sessões de procedimentos/exames, sobras de vagas, distribuição de cotas pela população,
 * solicitações de agendamento e de exames (inclusive externas), busca de agenda por especialidade/unidade e comprovante com código de barras Code 39.
 */

type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const csv = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);

/* ------------------------------ vagas livres (sobras) ------------------------------ */
/** Horários realmente livres hoje: não ocupados, não reservados, sem bloqueio nem feriado. */
export async function freeTimes(agendaId: string) {
  const a = await db.agenda.findUnique({ where: { id: agendaId }, include: { appointments: true, reserves: true } }); if (!a || a.status !== "ATIVA") return { agenda: a, times: [] as string[] };
  if (await core.holidayFor(a.date, a.unitId, "AGENDAMENTO", a.ignoreHoliday)) return { agenda: a, times: [] as string[] };
  const all = slotTimes(a.startTime, a.slots, a.intervalMin); const cov = coveredTimes(all, a.appointments.filter((x) => x.status !== "CANCELADO" && !x.isEncaixe)); const techReserved = new Set(all.slice(all.length - a.reserved)); const resv = new Set(a.reserves.map((r) => r.time));
  const times: string[] = []; for (const t of all) { if (cov.has(t) || techReserved.has(t) || resv.has(t)) continue; if (await core.blockFor(a, t)) continue; times.push(t); }
  return { agenda: a, times };
}
export type LeftoverFilter = { from?: Date; to?: Date; unitId?: string; specialtyId?: string; professionalId?: string; originUnitId?: string; role?: string };
/** Sobras de horários ainda disponíveis, por unidade de atendimento, profissional e especialidade, respeitando as restrições de origem e perfil. */
export async function leftoverSearch(f: LeftoverFilter = {}) {
  const from = dayStart(f.from ?? new Date()); const agendas = await db.agenda.findMany({ where: { status: "ATIVA", date: { gte: from, ...(f.to ? { lt: addDays(dayStart(f.to), 1) } : {}) }, ...(f.unitId ? { unitId: f.unitId } : {}), ...(f.specialtyId ? { specialtyId: f.specialtyId } : {}), ...(f.professionalId ? { professionalId: f.professionalId } : {}) }, include: { professional: true, specialty: true }, orderBy: [{ date: "asc" }, { startTime: "asc" }] });
  const units = new Map((await db.unit.findMany()).map((u) => [u.id, u.name])); const out: { agendaId: string; date: string; unit: string; specialty: string; professional: string; room: string | null; free: number; times: string[]; control: "TEMPO" | "QUANTIDADE_POR_TEMPO" }[] = [];
  for (const a of agendas) {
    if (a.restrictOrigin && csv(a.restrictOrigin).length && (!f.originUnitId || !csv(a.restrictOrigin).includes(f.originUnitId))) continue; if (a.restrictRoles && f.role && !csv(a.restrictRoles).includes(f.role)) continue;
    const { times } = await freeTimes(a.id); if (times.length) out.push({ agendaId: a.id, date: ymd(a.date), unit: units.get(a.unitId) ?? "—", specialty: a.specialty.name, professional: a.professional.name, room: a.room, free: times.length, times, control: a.slots > 1 ? "QUANTIDADE_POR_TEMPO" : "TEMPO" });
  }
  return out;
}
/** Valida a disponibilidade da sobra no momento do agendamento e só então agenda. */
export async function bookFromLeftover(o: { agendaId: string; time: string; patientId: string; originUnitId?: string | null; role?: string; by?: string; procedureCode?: string | null }) {
  const { times } = await freeTimes(o.agendaId); if (!times.includes(o.time)) return { ok: false as const, errors: ["A vaga deixou de estar disponível (já utilizada, reservada ou bloqueada)."], warns: [] as string[] };
  return core.bookAppointment({ agendaId: o.agendaId, time: o.time, patientId: o.patientId, role: o.role, by: o.by, originUnitId: o.originUnitId ?? null, procedureCode: o.procedureCode });
}

/* ------------------------------ busca de agenda ------------------------------ */
/** Agendas ativas compatíveis com a unidade, o profissional e a especialidade informados. */
export async function compatibleAgendas(f: { professionalId?: string; specialtyId?: string; unitId?: string; from?: Date }) {
  return db.agenda.findMany({ where: { status: "ATIVA", date: { gte: dayStart(f.from ?? new Date()) }, ...(f.professionalId ? { professionalId: f.professionalId } : {}), ...(f.specialtyId ? { specialtyId: f.specialtyId } : {}), ...(f.unitId ? { unitId: f.unitId } : {}) }, include: { professional: true, specialty: true }, orderBy: [{ date: "asc" }, { startTime: "asc" }] });
}
/** Profissionais com agenda ativa na unidade (e especialidade, se informada). */
export async function professionalsForUnit(unitId: string, specialtyId?: string) {
  const as = await compatibleAgendas({ unitId, specialtyId }); const m = new Map(as.map((a) => [a.professionalId, a.professional.name])); return [...m].map(([id, name]) => ({ id, name })).sort((x, y) => x.name.localeCompare(y.name));
}
/** Agenda pela especialidade, sem profissional definido: usa a primeira vaga livre que passa em todas as regras. */
export async function bookBySpecialty(o: { specialtyId: string; patientId: string; unitId?: string; from?: Date; role?: string; by?: string; originUnitId?: string | null; procedureCode?: string | null }) {
  for (const a of await compatibleAgendas({ specialtyId: o.specialtyId, unitId: o.unitId, from: o.from })) {
    const { times } = await freeTimes(a.id);
    for (const t of times) { const v = await core.validateBooking({ agendaId: a.id, time: t, patientId: o.patientId, role: o.role, originUnitId: o.originUnitId ?? null, procedureCode: o.procedureCode }); if (v.blocks.length) { if (v.blocks.some((b) => /Paciente não encontrado/.test(b))) return fail("Paciente não encontrado."); break; } const r = await core.bookAppointment({ agendaId: a.id, time: t, patientId: o.patientId, role: o.role, by: o.by, originUnitId: o.originUnitId ?? null, procedureCode: o.procedureCode }); if (r.ok) return { ok: true as const, appointment: r.appointment, professional: a.professional.name, warns: r.warns }; break; }
  }
  return fail("Não há vaga disponível para a especialidade.");
}

/* ------------------------------ sessões ------------------------------ */
export type SessionInput = { patientId: string; procedureCode: string; count: number; intervalDays?: number; from?: Date; unitId?: string; specialtyId?: string; originUnitId?: string | null; role?: string; by?: string; validityDays?: number; manual?: { agendaId: string; time: string }[] };
/** Agenda N sessões de um procedimento/exame: datas e horários distribuídos automaticamente (respeitando o intervalo) ou informados manualmente. Tudo ou nada. */
export async function bookSessions(o: SessionInput) {
  if (!(await db.patient.findUnique({ where: { id: o.patientId } }))) return fail("Paciente não encontrado."); const pr = await db.procedure.findUnique({ where: { code: o.procedureCode } }); if (!pr) return fail("Procedimento inexistente.");
  const max = await getSettingNum("agenda.sessions.max", 30); if (!Number.isInteger(o.count) || o.count < 1) return fail("Informe a quantidade de sessões."); if (o.count > max) return fail(`A quantidade de sessões não pode passar de ${max} (parâmetro da agenda).`);
  const interval = o.intervalDays ?? (await getSettingNum("agenda.sessions.intervalDays", 1)); if (!o.manual && (!Number.isInteger(interval) || interval < 1)) return fail("O intervalo entre sessões deve ser de ao menos 1 dia.");
  const plan: { agendaId: string; time: string; date: Date }[] = [];
  if (o.manual) {
    if (o.manual.length !== o.count) return fail(`Informe a data e o horário das ${o.count} sessões (recebidas ${o.manual.length}).`);
    const seen = new Set<string>(); for (const m of o.manual) { const a = await db.agenda.findUnique({ where: { id: m.agendaId } }); if (!a) return fail("Agenda inexistente em uma das sessões."); const k = `${m.agendaId}`; if (seen.has(k)) return fail("Duas sessões na mesma agenda: distribua em datas diferentes."); seen.add(k); plan.push({ agendaId: a.id, time: m.time, date: a.date }); }
    plan.sort((x, y) => x.date.getTime() - y.date.getTime());
  } else {
    let min = dayStart(o.from ?? new Date()); const cands = await compatibleAgendas({ specialtyId: o.specialtyId, unitId: o.unitId, from: min });
    for (let i = 0; i < o.count; i++) {
      let found: { agendaId: string; time: string; date: Date } | null = null;
      for (const a of cands.filter((c) => dayStart(c.date) >= min && !plan.some((p) => p.agendaId === c.id))) { const { times } = await freeTimes(a.id); for (const t of times) { const v = await core.validateBooking({ agendaId: a.id, time: t, patientId: o.patientId, role: o.role, originUnitId: o.originUnitId ?? null, procedureCode: o.procedureCode }); if (!v.blocks.length) { found = { agendaId: a.id, time: t, date: a.date }; break; } } if (found) break; }
      if (!found) return fail(`Não há vaga para a sessão ${i + 1} de ${o.count} respeitando o intervalo de ${interval} dia(s).`); plan.push(found); min = dayStart(addDays(dayStart(found.date), interval));
    }
  }
  const vd = o.validityDays ?? (await getSettingNum("agenda.authValidityDays", 0)); const validUntil = vd > 0 ? addDays(dayStart(plan[0].date), vd) : null;
  if (validUntil && plan.some((p) => dayStart(p.date) > validUntil)) return fail(`As sessões ultrapassam a validade da autorização (${vd} dia(s) a partir da primeira sessão).`);
  const groupId = `SES-${Date.now().toString(36).toUpperCase()}${randomInt(100, 999)}`; const made: string[] = [];
  for (const [i, p] of plan.entries()) {
    const r = await core.bookAppointment({ agendaId: p.agendaId, time: p.time, patientId: o.patientId, role: o.role, by: o.by, originUnitId: o.originUnitId ?? null, procedureCode: o.procedureCode });
    if (!r.ok) { for (const id of made) await core.cancelAppointment(id, { reason: "Sessões desfeitas: uma das sessões não pôde ser agendada.", by: o.by, enforceDeadline: false, returnQuota: true }); return fail(`Sessão ${i + 1}: ${r.errors.join(" ")}`); }
    made.push(r.appointment.id); await db.appointment.update({ where: { id: r.appointment.id }, data: { kind: pr.kind === "EXAME" ? "EXAME" : "PROCEDIMENTO", sessionGroupId: groupId, sessionNo: i + 1, sessionTotal: o.count, authValidUntil: validUntil } });
  }
  return { ok: true as const, groupId, appointmentIds: made, validUntil };
}
/** Guia com todas as sessões agendadas ao paciente. */
export async function sessionGuide(groupId: string) {
  const aps = await db.appointment.findMany({ where: { sessionGroupId: groupId, status: { not: "CANCELADO" } }, include: { patient: true, agenda: { include: { professional: true } } }, orderBy: { sessionNo: "asc" } }); if (!aps.length) return null;
  const units = new Map((await db.unit.findMany()).map((u) => [u.id, u.name])); const pr = await db.procedure.findUnique({ where: { code: aps[0].procedureCode ?? "" } });
  return { groupId, patient: aps[0].patient.name, procedure: pr?.name ?? aps[0].procedureCode, total: aps[0].sessionTotal ?? aps.length, validUntil: aps[0].authValidUntil, sessions: aps.map((a) => ({ no: a.sessionNo, date: ymd(a.date), time: a.time, professional: a.agenda?.professional.name ?? "—", unit: units.get(a.unitId ?? "") ?? "—", room: a.agenda?.room ?? null, protocol: a.notes })) };
}

/* ------------------------------ distribuição de vagas e cotas ------------------------------ */
export type DistUnit = { unit: string; pop: number; ignore?: boolean; manualQty?: number; manualValue?: number };
const splitInt = (total: number, weights: number[]) => { const sum = weights.reduce((s, w) => s + w, 0); if (!sum) return weights.map(() => 0); const raw = weights.map((w) => (total * w) / sum); const out = raw.map(Math.floor); let left = total - out.reduce((s, x) => s + x, 0); for (const i of raw.map((r, i) => [r % 1, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[1])) { if (left <= 0) break; out[i]++; left--; } return out; };
/** Distribui quantidade e valor pela população das unidades de origem; unidades ignoradas saem e o excedente é redistribuído proporcionalmente; valores manuais ficam fixos. */
export function distributionPlan(o: { total: number; totalValue?: number; units: DistUnit[] }) {
  if (!Number.isInteger(o.total) || o.total < 0) return fail("Quantidade total inválida."); const tv = o.totalValue ?? 0; if (tv < 0) return fail("Valor total inválido."); if (o.units.some((u) => u.pop < 0 || (u.manualQty ?? 0) < 0 || (u.manualValue ?? 0) < 0)) return fail("População, quantidade e valor não podem ser negativos.");
  const act = o.units.filter((u) => !u.ignore); if (!act.length) return fail("Nenhuma unidade de origem participa da distribuição.");
  const fixQ = act.filter((u) => u.manualQty != null), fixV = act.filter((u) => u.manualValue != null); const sumFixQ = fixQ.reduce((s, u) => s + (u.manualQty ?? 0), 0), sumFixV = Math.round(fixV.reduce((s, u) => s + (u.manualValue ?? 0), 0) * 100);
  if (sumFixQ > o.total) return fail("As quantidades informadas manualmente passam do total a distribuir."); if (sumFixV > Math.round(tv * 100)) return fail("Os valores informados manualmente passam do total a distribuir.");
  const autoQ = act.filter((u) => u.manualQty == null), autoV = act.filter((u) => u.manualValue == null);
  if ((o.total - sumFixQ) > 0 && !autoQ.some((u) => u.pop > 0)) return fail("Não há população nas unidades restantes para dividir a quantidade."); if (tv > 0 && Math.round(tv * 100) - sumFixV > 0 && !autoV.some((u) => u.pop > 0)) return fail("Não há população nas unidades restantes para dividir o valor.");
  const qAuto = splitInt(o.total - sumFixQ, autoQ.map((u) => u.pop)), vAuto = splitInt(Math.round(tv * 100) - sumFixV, autoV.map((u) => u.pop));
  const rows = o.units.map((u) => { if (u.ignore) return { unit: u.unit, pop: u.pop, qty: 0, value: 0, manual: false, ignored: true }; const qi = autoQ.indexOf(u), vi = autoV.indexOf(u); return { unit: u.unit, pop: u.pop, qty: u.manualQty ?? qAuto[qi], value: (u.manualValue != null ? Math.round(u.manualValue * 100) : vAuto[vi]) / 100, manual: u.manualQty != null || u.manualValue != null, ignored: false }; });
  return { ok: true as const, rows, totals: { population: act.reduce((s, u) => s + u.pop, 0), qty: o.total, value: tv, ignoredUnits: o.units.filter((u) => u.ignore).map((u) => u.unit) } };
}
/** Cidadãos distintos atendidos (atendimento finalizado) por unidade de origem nos últimos meses. */
export async function unitPopulations(months = 12, now = new Date()) {
  const from = new Date(now.getFullYear(), now.getMonth() - months, now.getDate()); const es = await db.encounter.findMany({ where: { status: "FINALIZADO", endedAt: { gte: from, lte: now }, unitId: { not: null } }, select: { unitId: true, patientId: true } }); const by = new Map<string, Set<string>>(); for (const e of es) { const s = by.get(e.unitId!) ?? new Set(); s.add(e.patientId); by.set(e.unitId!, s); }
  const names = new Map((await db.unit.findMany()).map((u) => [u.id, u.name])); return [...by].map(([unit, s]) => ({ unit, name: names.get(unit) ?? unit, pop: s.size })).sort((a, b) => b.pop - a.pop);
}
/** Grava a distribuição como cotas por unidade de origem (quantidade e valor), sem duplicar cotas ativas. */
export async function applyDistribution(o: { specialtyId: string; month: string; rows: { unit: string; qty: number; value: number }[]; professionalId?: string | null; label?: string }) {
  if (!/^\d{4}-\d{2}$/.test(o.month)) return fail("Competência inválida (AAAA-MM)."); if (!(await db.specialty.findUnique({ where: { id: o.specialtyId } }))) return fail("Especialidade inexistente.");
  let created = 0; const skipped: string[] = []; for (const r of o.rows) { if (r.qty <= 0) continue; if ((await core.quotaConflicts(o.specialtyId, o.month, r.unit, o.professionalId ?? null)).length) { skipped.push(r.unit); continue; } await db.quota.create({ data: { specialtyId: o.specialtyId, originUnit: r.unit, month: o.month, limitQty: r.qty, limitValue: r.value, professionalId: o.professionalId ?? null, label: o.label ?? "Distribuição por população" } }); created++; }
  return { ok: true as const, created, skipped };
}

/* ------------------------------ solicitações de agendamento e de exames ------------------------------ */
export type RequestInput = { kind: "CONSULTA" | "PROCEDIMENTO" | "EXAME"; patientId: string; specialtyId?: string; procedureCode?: string; originUnitId?: string; external?: boolean; municipality?: string; requesterName?: string; requesterEntity?: string; labName?: string; labCnes?: string; withoutEncounter?: boolean; notes?: string; by?: string };
export async function createRequest(o: RequestInput) {
  if (!["CONSULTA", "PROCEDIMENTO", "EXAME"].includes(o.kind)) return fail("Tipo de solicitação inválido."); if (!(await db.patient.findUnique({ where: { id: o.patientId } }))) return fail("Paciente não encontrado.");
  if (o.kind === "CONSULTA") { if (!o.specialtyId || !(await db.specialty.findUnique({ where: { id: o.specialtyId } }))) return fail("Informe a especialidade da consulta."); } else if (!o.procedureCode || !(await db.procedure.findUnique({ where: { code: o.procedureCode } }))) return fail("Informe um procedimento/exame existente.");
  if (o.withoutEncounter && o.kind === "CONSULTA") return fail("Solicitação sem atendimento só se aplica a exames e procedimentos.");
  if (o.external) {
    const m = (o.municipality ?? "").trim(); if (!m) return fail("Informe o município de origem da solicitação externa."); const ok = csv(await getSetting("agenda.municipiosPactuados", "")).some((x) => x.toLowerCase() === m.toLowerCase()); if (!ok) return fail(`O município ${m} não tem pactuação com a entidade.`); if (!o.requesterName?.trim()) return fail("Informe o solicitante externo.");
  } else { if (!o.originUnitId || !(await db.unit.findUnique({ where: { id: o.originUnitId } }))) return fail("Informe a unidade de origem da solicitação."); }
  if (o.labName != null && o.labName.trim() === "" ) return fail("Informe o nome do laboratório."); if (o.labCnes && !/^\d{7}$/.test(o.labCnes)) return fail("CNES inválido (7 dígitos).");
  if (o.labName && o.kind !== "EXAME") return fail("Laboratório só se aplica a solicitações de exames.");
  return { ok: true as const, request: await db.schedRequest.create({ data: { kind: o.kind, patientId: o.patientId, specialtyId: o.specialtyId ?? null, procedureCode: o.procedureCode ?? null, originUnitId: o.originUnitId ?? null, external: !!o.external, municipality: o.municipality?.trim() || null, requesterName: o.requesterName?.trim() || null, requesterEntity: o.requesterEntity?.trim() || null, labName: o.labName?.trim() || null, labCnes: o.labCnes || null, withoutEncounter: !!o.withoutEncounter, notes: o.notes ?? null, createdBy: o.by ?? null } }) };
}
export async function cancelRequest(id: string) { const r = await db.schedRequest.findUnique({ where: { id } }); if (!r) return fail("Solicitação inexistente."); if (r.status !== "ABERTA") return fail("Só solicitações abertas podem ser canceladas."); await db.schedRequest.update({ where: { id }, data: { status: "CANCELADA" } }); return { ok: true as const }; }
/** Agenda a solicitação aberta e a vincula ao agendamento. */
export async function scheduleRequest(id: string, agendaId: string, time: string, o: { role?: string; by?: string } = {}) {
  const r = await db.schedRequest.findUnique({ where: { id } }); if (!r) return fail("Solicitação inexistente."); if (r.status !== "ABERTA") return fail("A solicitação já foi atendida ou cancelada.");
  const b = await core.bookAppointment({ agendaId, time, patientId: r.patientId, role: o.role, by: o.by, originUnitId: r.originUnitId, procedureCode: r.procedureCode }); if (!b.ok) return fail(b.errors.join(" "));
  await db.schedRequest.update({ where: { id }, data: { status: "AGENDADA", appointmentId: b.appointment.id } }); return { ok: true as const, appointment: b.appointment };
}
/** Relatório de solicitações de agendamento. */
export async function requestReport(f: { from?: Date; to?: Date; kind?: string; status?: string; external?: boolean } = {}) {
  const rs = await db.schedRequest.findMany({ where: { ...(f.from || f.to ? { createdAt: { ...(f.from ? { gte: dayStart(f.from) } : {}), ...(f.to ? { lt: addDays(dayStart(f.to), 1) } : {}) } } : {}), ...(f.kind ? { kind: f.kind } : {}), ...(f.status ? { status: f.status } : {}), ...(f.external != null ? { external: f.external } : {}) }, orderBy: { createdAt: "asc" } });
  const pats = new Map((await db.patient.findMany({ where: { id: { in: rs.map((r) => r.patientId) } } })).map((p) => [p.id, p.name])), units = new Map((await db.unit.findMany()).map((u) => [u.id, u.name])), specs = new Map((await db.specialty.findMany()).map((s) => [s.id, s.name])), procs = new Map((await db.procedure.findMany({ where: { code: { in: rs.map((r) => r.procedureCode ?? "") } } })).map((p) => [p.code, p.name]));
  const count = (k: (r: (typeof rs)[number]) => string) => { const o: Record<string, number> = {}; for (const r of rs) o[k(r)] = (o[k(r)] ?? 0) + 1; return o; };
  return { rows: rs.map((r) => ({ id: r.id, createdAt: r.createdAt, kind: r.kind, status: r.status, patient: pats.get(r.patientId) ?? "—", item: r.specialtyId ? specs.get(r.specialtyId) ?? "—" : procs.get(r.procedureCode ?? "") ?? r.procedureCode ?? "—", origin: r.external ? `${r.municipality} (externa)` : units.get(r.originUnitId ?? "") ?? "—", requester: r.requesterName ?? r.labName ?? r.requesterEntity ?? "—", withoutEncounter: r.withoutEncounter })), total: rs.length, byStatus: count((r) => r.status), byKind: count((r) => r.kind), external: rs.filter((r) => r.external).length };
}

/* ------------------------------ comprovante: senha única e código de barras Code 39 ------------------------------ */
const C39: Record<string, string> = { "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn", A: "wnnnnwnnw", B: "nnwnnwnnw", C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn", F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn", K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww", O: "wnnnwnnwn", P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn", U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn", Z: "nwwnwnnnn", "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "*": "nwnnwnwnn" };
export const CODE39_TABLE = C39;
/** Módulos do Code 39 (largura estreita = 1, larga = 3, espaço entre caracteres = 1) com início/fim "*". */
export function code39(text: string) {
  const t = text.toUpperCase(); if (!t || [...t].some((c) => !(c in C39) || c === "*")) return null; const mods: { w: number; bar: boolean }[] = []; [..."*" + t + "*"].forEach((c, ci) => { if (ci > 0) mods.push({ w: 1, bar: false }); [...C39[c]].forEach((e, i) => mods.push({ w: e === "w" ? 3 : 1, bar: i % 2 === 0 })); });
  return { text: t, mods, width: mods.reduce((s, m) => s + m.w, 0) };
}
/** Decodifica os módulos de volta ao texto (verificação do código gerado). */
export function decodeCode39(mods: { w: number; bar: boolean }[]) {
  const chars: string[] = []; let i = 0; const rev = Object.fromEntries(Object.entries(C39).map(([k, v]) => [v, k])); while (i < mods.length) { const pat = mods.slice(i, i + 9).map((m) => (m.w >= 2 ? "w" : "n")).join(""); const c = rev[pat]; if (!c) return null; chars.push(c); i += 10; }
  return chars.length >= 3 && chars[0] === "*" && chars[chars.length - 1] === "*" ? chars.slice(1, -1).join("") : null;
}
export function code39Svg(text: string, height = 46) { const c = code39(text); if (!c) return null; let x = 0; const rects = c.mods.map((m) => { const r = m.bar ? `<rect x="${x}" y="0" width="${m.w}" height="${height}" fill="#000"/>` : ""; x += m.w; return r; }).join(""); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${c.width} ${height}" preserveAspectRatio="none" role="img" aria-label="Código de barras ${c.text}">${rects}</svg>`; }
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Senha única do comprovante (10 caracteres), gerada uma vez por agendamento e verificável pelo prestador. */
export async function voucherCodeFor(appointmentId: string) {
  const ap = await db.appointment.findUnique({ where: { id: appointmentId } }); if (!ap) return null; if (ap.voucherCode) return ap.voucherCode;
  for (let k = 0; k < 10; k++) { const code = Array.from({ length: 10 }, () => ALPHA[randomInt(ALPHA.length)]).join(""); try { await db.appointment.update({ where: { id: appointmentId }, data: { voucherCode: code } }); return code; } catch { /* colisão: tenta outra */ } }
  return null;
}
export async function verifyVoucher(code: string) {
  const ap = await db.appointment.findUnique({ where: { voucherCode: code.trim().toUpperCase() }, include: { patient: true } }); if (!ap) return { valid: false as const }; return { valid: true as const, appointmentId: ap.id, patient: ap.patient.name, date: ymd(ap.date), time: ap.time, status: ap.status };
}
/** Dados do comprovante: protocolo, senha única, código de barras, local e sala. */
export async function voucherData(appointmentId: string) {
  const ap = await db.appointment.findUnique({ where: { id: appointmentId }, include: { patient: true, agenda: { include: { professional: true, specialty: true } } } }); if (!ap) return null; const code = await voucherCodeFor(ap.id); const unit = ap.unitId ? await db.unit.findUnique({ where: { id: ap.unitId } }) : null;
  return { appointmentId: ap.id, protocol: ap.notes ?? ap.id.slice(0, 10), code, svg: code ? code39Svg(code) : null, patient: ap.patient.name, cns: ap.patient.cns, date: ymd(ap.date), time: ap.time, specialty: ap.agenda?.specialty.name ?? null, professional: ap.agenda?.professional.name ?? null, unit: unit?.name ?? null, room: ap.agenda?.room ?? null, obs: ap.agenda?.obs ?? null, orientations: await (await import("./agendaReg")).orientations(ap.id), group: (await (await import("./agendaReg")).groupLabel(ap.id))?.name ?? null, auto: ap.auto, agreementValue: ap.agreementValue };
}
/** Comprovantes individuais de um agendamento em grupo. */
export async function groupVouchers(groupId: string) {
  const aps = await db.appointment.findMany({ where: { groupId, status: { not: "CANCELADO" } }, include: { patient: true, agenda: { include: { professional: true } } }, orderBy: { time: "asc" } }); const out = []; for (const a of aps) out.push({ appointmentId: a.id, groupId, patient: a.patient.name, date: ymd(a.date), time: a.time, professional: a.agenda?.professional.name ?? "—", room: a.agenda?.room ?? null, code: await voucherCodeFor(a.id) }); return out;
}

/* ------------------------------ relatório de capacidade ------------------------------ */
/** Capacidade, agendamentos de consultas e de exames e saldo por unidade, com percentual de ocupação. */
export async function capacityReport(f: { from: Date; to: Date; unitId?: string }) {
  const as = await db.agenda.findMany({ where: { status: "ATIVA", date: { gte: dayStart(f.from), lt: addDays(dayStart(f.to), 1) }, ...(f.unitId ? { unitId: f.unitId } : {}) }, include: { appointments: true } }); const units = new Map((await db.unit.findMany()).map((u) => [u.id, u.name])); const by = new Map<string, { capacity: number; consultas: number; exames: number }>();
  for (const a of as) { const x = by.get(a.unitId) ?? { capacity: 0, consultas: 0, exames: 0 }; x.capacity += Math.max(0, a.slots - a.reserved); for (const ap of a.appointments.filter((p) => p.status !== "CANCELADO" && !p.isEncaixe)) { if (ap.kind === "EXAME") x.exames++; else x.consultas++; } by.set(a.unitId, x); }
  const rows = [...by].map(([unit, x]) => { const used = x.consultas + x.exames; return { unit: units.get(unit) ?? unit, capacity: x.capacity, consultas: x.consultas, exames: x.exames, free: Math.max(0, x.capacity - used), pct: x.capacity ? Math.round((used / x.capacity) * 1000) / 10 : 0 }; }).sort((a, b) => a.unit.localeCompare(b.unit));
  const t = rows.reduce((s, r) => ({ capacity: s.capacity + r.capacity, used: s.used + r.consultas + r.exames }), { capacity: 0, used: 0 }); return { rows, totalCapacity: t.capacity, totalUsed: t.used, pct: t.capacity ? Math.round((t.used / t.capacity) * 1000) / 10 : 0 };
}
