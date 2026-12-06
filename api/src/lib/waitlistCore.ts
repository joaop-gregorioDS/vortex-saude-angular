import { db, getSettingNum } from "./db";
import { bookAppointment, restoreWaitlistForAppointment } from "./agendaCore";
import { slotTimes } from "./scheduling";

/** Núcleo da regulação (onda 2): protocolos de acesso, listas de espera, etapas, notificações, transferência, unificação e agendamento a partir da lista. */

export const REGULATOR_ROLES = ["ADMIN", "GESTOR", "REGULADOR"];
export const isRegulator = (role?: string) => REGULATOR_ROLES.includes(role ?? "");
const OPEN = ["AGUARDANDO", "REGULADO"];
const csv = (v?: string | null) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);
const dayMs = 86_400_000;
const bool = async (k: string, def: number) => (await getSettingNum(k, def)) === 1;

export const SITUATION_STATUS: Record<string, string> = { INICIAL: "AGUARDANDO", MOVIMENTO: "AGUARDANDO", REGULADA: "REGULADO", BAIXA: "BAIXADO", CANCELAMENTO: "CANCELADO", NEGADA: "NEGADO" };

export const DEFAULT_SITUATIONS = [
  { name: "Solicitada", kind: "INICIAL", limitDays: 0, notify: false }, { name: "Em análise", kind: "MOVIMENTO", limitDays: 15, notify: true },
  { name: "Regulada", kind: "REGULADA", limitDays: 30, notify: true }, { name: "Agendada", kind: "BAIXA", limitDays: 0, notify: false },
  { name: "Negada", kind: "NEGADA", limitDays: 0, notify: true }, { name: "Cancelada", kind: "CANCELAMENTO", limitDays: 0, notify: false },
  { name: "Transferida", kind: "MOVIMENTO", limitDays: 15, notify: true }, { name: "Unificada", kind: "CANCELAMENTO", limitDays: 0, notify: false },
  { name: "Baixa por agendamento", kind: "BAIXA", limitDays: 0, notify: false }, { name: "Retorno à lista", kind: "MOVIMENTO", limitDays: 15, notify: true },
];
export async function ensureSituations() {
  for (const s of DEFAULT_SITUATIONS) await db.waitlistSituation.upsert({ where: { name: s.name }, update: {}, create: s });
}

/* ------------------------------ protocolos ------------------------------ */
export type QType = "TEXTO" | "CAIXA" | "NUMERICA" | "DECIMAL" | "LISTA" | "DATA";
export function validateAnswer(type: string, value: string, options?: string | null) {
  const v = value.trim();
  if (type === "NUMERICA") return /^-?\d+$/.test(v);
  if (type === "DECIMAL") return /^-?\d+([.,]\d+)?$/.test(v);
  if (type === "DATA") return !Number.isNaN(Date.parse(v));
  if (type === "CAIXA") return ["sim", "nao", "não", "true", "false"].includes(v.toLowerCase());
  if (type === "LISTA") return csv(options).includes(v);
  return v.length > 0;
}
export async function createProtocol(o: { name: string; kind?: string; specialtyIds?: string[]; procedureCodes?: string[]; requesterSpecialtyIds?: string[]; keywords?: string[]; cidRequired?: boolean }) {
  return db.accessProtocol.create({ data: { name: o.name, kind: o.kind ?? "CONSULTA", specialtyIds: o.specialtyIds?.join(",") || null, procedureCodes: o.procedureCodes?.join(",") || null, requesterSpecialtyIds: o.requesterSpecialtyIds?.join(",") || null, keywords: o.keywords?.join(",") || null, cidRequired: !!o.cidRequired } });
}
export async function addQuestion(protocolId: string, q: { text: string; type?: QType; options?: string[]; required?: boolean; mustBe?: string; boost?: number; order?: number }) {
  const n = await db.protocolQuestion.count({ where: { protocolId } });
  return db.protocolQuestion.create({ data: { protocolId, text: q.text, type: q.type ?? "TEXTO", options: q.options?.join(",") || null, required: q.required ?? true, mustBe: q.mustBe ?? null, boost: q.boost ?? 0, order: q.order ?? n } });
}
export async function reorderQuestions(protocolId: string, orderedIds: string[]) {
  for (let i = 0; i < orderedIds.length; i++) await db.protocolQuestion.update({ where: { id: orderedIds[i] }, data: { order: i } });
  return db.protocolQuestion.findMany({ where: { protocolId }, orderBy: { order: "asc" } });
}
export async function addPosition(protocolId: string, name: string, priority: number) {
  const n = await db.protocolPosition.count({ where: { protocolId } });
  return db.protocolPosition.create({ data: { protocolId, name, priority, order: n } });
}
/** Cópia exata do protocolo (perguntas e posições), associando-o a outras especialidades/procedimentos. */
export async function copyProtocol(id: string, target: { specialtyIds?: string[]; procedureCodes?: string[]; name?: string }) {
  const p = await db.accessProtocol.findUnique({ where: { id }, include: { questions: true, positions: true } });
  if (!p) return null;
  const c = await db.accessProtocol.create({ data: { name: target.name ?? `${p.name} (cópia)`, kind: p.kind, specialtyIds: target.specialtyIds?.join(",") ?? null, procedureCodes: target.procedureCodes?.join(",") ?? null, requesterSpecialtyIds: p.requesterSpecialtyIds, keywords: p.keywords, cidRequired: p.cidRequired, returnNeedsExpected: p.returnNeedsExpected } });
  for (const q of p.questions) await db.protocolQuestion.create({ data: { protocolId: c.id, order: q.order, text: q.text, type: q.type, options: q.options, required: q.required, mustBe: q.mustBe, boost: q.boost } });
  for (const x of p.positions) await db.protocolPosition.create({ data: { protocolId: c.id, name: x.name, priority: x.priority, order: x.order } });
  return c;
}
/** Protocolo aplicável ao destino; ou, pelo texto da justificativa, o protocolo cujo termo-chave aparece (vínculo automático). */
export async function protocolFor(target: { specialtyId?: string | null; procedureCode?: string | null }, justification?: string) {
  const ps = await db.accessProtocol.findMany({ where: { active: true } });
  const byTarget = ps.find((p) => (target.specialtyId && csv(p.specialtyIds).includes(target.specialtyId)) || (target.procedureCode && csv(p.procedureCodes).includes(target.procedureCode)));
  if (byTarget) return byTarget;
  const text = (justification ?? "").toLowerCase();
  return ps.find((p) => csv(p.keywords).some((k) => text.includes(k.toLowerCase()))) ?? null;
}
export async function matchKeywords(justification: string) {
  const text = justification.toLowerCase();
  const ps = await db.accessProtocol.findMany({ where: { active: true } });
  return ps.filter((p) => csv(p.keywords).some((k) => text.includes(k.toLowerCase()))).map((p) => ({ id: p.id, name: p.name }));
}

/* ------------------------------ inclusão ------------------------------ */
export type EnrollInput = {
  patientId: string; kind?: "CONSULTA" | "EXAME" | "PROCEDIMENTO"; specialtyId?: string | null; procedureCode?: string | null; protocolId?: string | null;
  priority?: number; originUnit?: string | null; requesterId?: string | null; destUnit?: string | null; cid?: string | null; isReturn?: boolean; expectedDate?: Date | null;
  role: string; by: string; answers?: Record<string, string>; justification?: string; laudoType?: "NENHUM" | "AIH" | "APAC"; laudo?: Record<string, string>; notes?: string; sessions?: number;
};
const LAUDO_REQ: Record<string, string[]> = { AIH: ["diagnostico", "cid", "condicoes", "procedimento", "justificativa"], APAC: ["diagnostico", "cid", "procedimento", "justificativa", "cns"] };

export async function enroll(i: EnrollInput) {
  const errors: string[] = [];
  const kind = i.kind ?? (i.specialtyId ? "CONSULTA" : "EXAME");
  const regulator = isRegulator(i.role);
  const patient = await db.patient.findUnique({ where: { id: i.patientId } });
  if (!patient) return { ok: false as const, errors: ["Paciente não encontrado."] };
  if (!i.specialtyId && !i.procedureCode) errors.push("Informe a especialidade ou o procedimento/exame.");
  { const sp = i.specialtyId ? await db.specialty.findUnique({ where: { id: i.specialtyId } }) : null; const miss = await (await import("./agendaExt")).missingDocs(i.patientId, { cbo: sp?.cbo, procedureCode: i.procedureCode }); if (miss.length) errors.push(`Anexo(s) obrigatório(s) ausente(s) para o usuário: ${miss.join(", ")}.`); }
  // duplicidade
  const dup = await db.waitlistEntry.findFirst({ where: { patientId: i.patientId, status: { in: OPEN }, ...(i.specialtyId ? { specialtyId: i.specialtyId } : {}), ...(i.procedureCode ? { procedureCode: i.procedureCode } : {}) } });
  if (dup) errors.push("Já existe lista de espera em aberto deste paciente para o mesmo destino (duplicidade).");
  // direcionamento pelo solicitante
  if (!regulator && i.destUnit) {
    if (kind === "CONSULTA" && (await bool("waitlist.blockDestConsulta", 1))) errors.push("O solicitante não pode direcionar a unidade/profissional de atendimento em consultas.");
    if (kind !== "CONSULTA" && (await bool("waitlist.blockDestExame", 1))) errors.push("O solicitante não pode direcionar a unidade de atendimento em procedimentos/exames.");
  }
  // retorno
  if (i.isReturn) {
    if (!i.requesterId) errors.push("Profissional solicitante obrigatório em consultas de retorno.");
    if ((await bool("waitlist.returnNeedsExpected", 0)) && !i.expectedDate) errors.push("Informe a data de previsão do atendimento (retorno).");
  }
  // protocolo
  const protocol = i.protocolId ? await db.accessProtocol.findUnique({ where: { id: i.protocolId }, include: { questions: { orderBy: { order: "asc" } }, positions: { orderBy: { order: "asc" } } } })
    : await (async () => { const p = await protocolFor({ specialtyId: i.specialtyId, procedureCode: i.procedureCode }, i.justification); return p ? db.accessProtocol.findUnique({ where: { id: p.id }, include: { questions: { orderBy: { order: "asc" } }, positions: { orderBy: { order: "asc" } } } }) : null; })();
  let priority = i.priority ?? 3, locked = false, positionName: string | null = null;
  if (!regulator && (await bool("waitlist.blockPriorityRequester", 0))) priority = 3;
  if (protocol) {
    if (protocol.requesterSpecialtyIds && i.requesterId) { const rq = await db.requester.findUnique({ where: { id: i.requesterId } }); if (!rq?.specialtyId || !csv(protocol.requesterSpecialtyIds).includes(rq.specialtyId)) errors.push("Especialidade do profissional solicitante não está apta a solicitar este protocolo de acesso."); }
    if (protocol.requesterSpecialtyIds && !i.requesterId) errors.push("Informe o profissional solicitante (o protocolo restringe as especialidades aptas).");
    let boost = 0, hasCriteria = false, allMet = true;
    for (const q of protocol.questions) {
      const a = i.answers?.[q.id];
      if (a == null || a === "") { if (q.required) errors.push(`Resposta obrigatória do protocolo: "${q.text}".`); if (q.mustBe) allMet = false; continue; }
      if (!validateAnswer(q.type, a, q.options)) { errors.push(`Resposta inválida para "${q.text}" (tipo ${q.type}).`); continue; }
      if (q.mustBe) { hasCriteria = true; if (a.trim().toLowerCase() !== q.mustBe.trim().toLowerCase()) { errors.push(`Critério do protocolo não cumprido: "${q.text}" deve ser "${q.mustBe}".`); allMet = false; } else boost += q.boost; }
    }
    if (protocol.cidRequired && !i.cid) errors.push("CID obrigatório para este protocolo.");
    if (!errors.length && hasCriteria && allMet) { priority = Math.max(1, priority - boost); locked = true; }
    const pos = protocol.positions.find((p) => p.priority === priority) ?? null; positionName = pos?.name ?? null;
  }
  if ((await bool("waitlist.cidRequired", 0)) && !i.cid) errors.push("CID obrigatório (parâmetro do município).");
  // laudos
  const laudoType = i.laudoType ?? "NENHUM";
  if (laudoType !== "NENHUM") {
    const first = !(await db.waitlistEntry.findFirst({ where: { patientId: i.patientId, laudoType } }));
    const miss = LAUDO_REQ[laudoType].filter((f) => !i.laudo?.[f]);
    if (first && miss.length) errors.push(`Laudo de ${laudoType === "AIH" ? "Internação" : "APAC"} incompleto: ${miss.join(", ")}.`);
    if (laudoType === "APAC" && i.laudo?.numero) { const all = await db.waitlistEntry.findMany({ where: { laudoType: "APAC", status: { not: "CANCELADO" } }, select: { laudo: true } }); if (all.some((e) => { try { return JSON.parse(e.laudo ?? "{}").numero === i.laudo!.numero; } catch { return false; } })) errors.push("Laudo de APAC já inserido em outra lista de espera (duplicidade)."); }
  }
  if (errors.length) return { ok: false as const, errors };
  const e = await db.waitlistEntry.create({ data: { patientId: i.patientId, kind, specialtyId: i.specialtyId ?? null, procedureCode: i.procedureCode ?? null, protocolId: protocol?.id ?? null, priority, priorityLocked: locked, positionName, originUnit: i.originUnit ?? null, requesterId: i.requesterId ?? null, destUnit: i.destUnit ?? null, cid: i.cid ?? null, isReturn: !!i.isReturn, expectedDate: i.expectedDate ?? null, accessVia: regulator ? "REGULACAO" : "SOLICITANTE", laudoType, laudo: i.laudo ? JSON.stringify(i.laudo) : null, answers: i.answers ? JSON.stringify(i.answers) : null, justification: i.justification ?? null, notes: i.notes ?? null, sessions: i.sessions ?? 1, situation: "Solicitada" } });
  await db.waitlistStage.create({ data: { entryId: e.id, situation: "Solicitada", responsible: i.by, priority, priorityLevel: positionName ?? `Nível ${priority}`, condition: "ABERTA", justification: i.justification ?? null } });
  return { ok: true as const, entry: e, locked };
}

/* ------------------------------ ordenação e consulta ------------------------------ */
export type Filter = { kind?: string; laudoType?: string; situation?: string; status?: string; protocolId?: string; patientId?: string; specialtyId?: string; procedureCode?: string; groupPrefix?: string; originUnit?: string; destUnit?: string; requesterId?: string; viewer?: { unitId?: string | null; role: string; waitlistSpecialtyIds?: string | null; waitlistProcedureCodes?: string | null } };
export async function listEntries(f: Filter = {}) {
  const where: Record<string, unknown> = {};
  if (f.kind) where.kind = f.kind; if (f.laudoType) where.laudoType = f.laudoType; if (f.situation) where.situation = f.situation; if (f.status) where.status = f.status;
  if (f.protocolId) where.protocolId = f.protocolId; if (f.patientId) where.patientId = f.patientId; if (f.specialtyId) where.specialtyId = f.specialtyId; if (f.procedureCode) where.procedureCode = f.procedureCode;
  if (f.groupPrefix) where.procedureCode = { startsWith: f.groupPrefix }; if (f.originUnit) where.originUnit = f.originUnit; if (f.destUnit) where.destUnit = f.destUnit; if (f.requesterId) where.requesterId = f.requesterId;
  if (f.viewer && (await bool("waitlist.restrictByOrigin", 0)) && !isCentral(f.viewer.unitId, await centralUnits()) && !isRegulator(f.viewer.role)) where.originUnit = f.viewer.unitId ?? "__nenhuma__";
  let rows = await db.waitlistEntry.findMany({ where, include: { patient: true, stages: { orderBy: { at: "asc" } } } });
  if (f.viewer && !isRegulator(f.viewer.role)) rows = (await import("./cfgCore")).filterWaitlistForOperator(rows, f.viewer);
  const positions = await db.protocolPosition.findMany();
  const ord = new Map(positions.map((p) => [`${p.protocolId}|${p.name}`, p.order]));
  const sorted = rows.sort((a, b) => a.priority - b.priority || (ord.get(`${a.protocolId}|${a.positionName}`) ?? 99) - (ord.get(`${b.protocolId}|${b.positionName}`) ?? 99) || a.requestedAt.getTime() - b.requestedAt.getTime());
  const counter = new Map<string, number>();
  return sorted.map((e) => { const key = e.specialtyId ?? e.procedureCode ?? "-"; const n = OPEN.includes(e.status) ? (counter.get(key) ?? 0) + 1 : 0; if (OPEN.includes(e.status)) counter.set(key, n); return { ...e, position: n }; });
}
const centralUnits = async () => csv((await db.setting.findUnique({ where: { key: "waitlist.centralUnits" } }))?.value);
const isCentral = (unitId: string | null | undefined, central: string[]) => !!unitId && central.includes(unitId);
export async function waitingCounts() {
  const open = await db.waitlistEntry.findMany({ where: { status: { in: OPEN } } });
  const by = (k: (e: (typeof open)[number]) => string | null) => { const m = new Map<string, number>(); for (const e of open) { const key = k(e); if (key) m.set(key, (m.get(key) ?? 0) + 1); } return [...m.entries()].map(([key, n]) => ({ key, n })); };
  return { total: open.length, bySpecialty: by((e) => e.specialtyId), byProcedure: by((e) => e.procedureCode) };
}
export async function patientHistory(patientId: string, type?: "CONSULTA" | "PROCEDIMENTO" | "EXAME" | "APAC" | "AIH", status?: string) {
  return db.waitlistEntry.findMany({ where: { patientId, ...(type === "APAC" || type === "AIH" ? { laudoType: type } : type ? { kind: type } : {}), ...(status ? { status } : {}) }, include: { stages: { orderBy: { at: "asc" } } }, orderBy: { requestedAt: "desc" } });
}
export async function answersByPatient(patientId: string, protocolId?: string) {
  const es = await db.waitlistEntry.findMany({ where: { patientId, ...(protocolId ? { protocolId } : {}), answers: { not: null } }, include: { stages: false } });
  const out: { entryId: string; protocolId: string | null; question: string; answer: string }[] = [];
  for (const e of es) { const a = JSON.parse(e.answers ?? "{}") as Record<string, string>; const qs = await db.protocolQuestion.findMany({ where: { id: { in: Object.keys(a) } } }); for (const q of qs) out.push({ entryId: e.id, protocolId: e.protocolId, question: q.text, answer: a[q.id] }); }
  return out;
}
export async function searchByProtocol(protocolId: string) { return listEntries({ protocolId, status: "AGUARDANDO" }); }
export function stageDurations(stages: { situation: string; at: Date }[], now = new Date()) {
  return stages.map((s, i) => ({ situation: s.situation, days: Math.round(((stages[i + 1]?.at ?? now).getTime() - s.at.getTime()) / dayMs * 10) / 10 }));
}

/* ------------------------------ etapas ------------------------------ */
export type MoveInput = { situation: string; role: string; by: string; justification?: string; observation?: string; priority?: number; priorityLevel?: string; mode?: "NEW" | "REPLACE_LAST" };
export async function moveStage(entryId: string, m: MoveInput) {
  const e = await db.waitlistEntry.findUnique({ where: { id: entryId } });
  if (!e) return { ok: false as const, error: "Lista de espera inexistente." };
  const sit = await db.waitlistSituation.findUnique({ where: { name: m.situation } });
  if (!sit || !sit.active) return { ok: false as const, error: `Situação "${m.situation}" inexistente ou inativa.` };
  if (sit.roles && !csv(sit.roles).includes(m.role)) return { ok: false as const, error: `O perfil ${m.role} não pode usar a situação "${sit.name}".` };
  const regulator = isRegulator(m.role);
  if (e.status === "NEGADO" && !regulator && sit.kind !== "NEGADA") return { ok: false as const, error: "Solicitação negada pela regulação não pode ser reaberta pelo solicitante." };
  if (sit.kind === "CANCELAMENTO" && (!m.justification?.trim() || !m.observation?.trim())) return { ok: false as const, error: "Informe o motivo e a observação do cancelamento." };
  let priority = e.priority;
  if (m.priority != null && m.priority !== e.priority) {
    if (!regulator && (await bool("waitlist.blockPriorityRequester", 0))) return { ok: false as const, error: "Somente a regulação pode alterar a prioridade das etapas." };
    if (e.priorityLocked && !regulator) return { ok: false as const, error: "Prioridade definida automaticamente pelo protocolo: não pode ser modificada pelo solicitante." };
    priority = m.priority;
  } else if (m.priority != null && regulator && e.priority === 3 && e.accessVia === "SOLICITANTE") priority = m.priority;
  const status = SITUATION_STATUS[sit.kind] ?? "AGUARDANDO";
  const last = await db.waitlistStage.findFirst({ where: { entryId }, orderBy: { at: "desc" } });
  let stage;
  if (m.mode === "REPLACE_LAST" && last) {
    if (!regulator) return { ok: false as const, error: "Somente reguladores alteram a última etapa." };
    stage = await db.waitlistStage.update({ where: { id: last.id }, data: { situation: sit.name, at: new Date(), responsible: m.by, priority, priorityLevel: m.priorityLevel ?? last.priorityLevel, justification: m.justification ?? last.justification, observation: m.observation ?? last.observation } });
  } else stage = await db.waitlistStage.create({ data: { entryId, situation: sit.name, responsible: m.by, priority, priorityLevel: m.priorityLevel ?? `Nível ${priority}`, condition: status, justification: m.justification ?? null, observation: m.observation ?? null } });
  await db.waitlistEntry.update({ where: { id: entryId }, data: { situation: sit.name, status, priority, updatedAt: new Date(), ...(status === "REGULADO" ? { regulatedBy: m.by, regulatedAt: new Date() } : {}), ...(m.priority != null ? {} : {}) } });
  if (sit.notify) await db.waitlistNotice.create({ data: { entryId, stageId: stage.id, kind: "MOVIMENTO" } });
  return { ok: true as const, stage };
}
export async function moveMany(ids: string[], m: MoveInput) {
  let n = 0; const errors: string[] = [];
  for (const id of ids) { const r = await moveStage(id, m); if (r.ok) n++; else errors.push(r.error); }
  return { moved: n, errors };
}
export async function addStages(entryId: string, list: Omit<MoveInput, "role" | "by">[], by: string, role: string) {
  if (!isRegulator(role)) return { ok: false as const, error: "Somente reguladores incluem múltiplas etapas." };
  for (const s of list) { const r = await moveStage(entryId, { ...s, by, role }); if (!r.ok) return r; }
  return { ok: true as const };
}
/** Baixa manual para unidades fora da rede municipal. */
export async function manualBaixa(entryId: string, by: string, role: string, destination: string) {
  return moveStage(entryId, { situation: "Baixa por agendamento", by, role, justification: `Baixa manual — atendimento fora da rede municipal: ${destination}`, observation: destination });
}

/* ------------------------------ notificações ------------------------------ */
export async function sweepOverdue(now = new Date()) {
  const sits = new Map((await db.waitlistSituation.findMany()).map((s) => [s.name, s]));
  const entries = await db.waitlistEntry.findMany({ where: { status: { in: OPEN } }, include: { stages: { orderBy: { at: "desc" }, take: 1 } } });
  let n = 0;
  for (const e of entries) {
    const st = e.stages[0]; const sit = st && sits.get(st.situation); if (!st || !sit || !sit.limitDays) continue;
    if ((now.getTime() - st.at.getTime()) / dayMs <= sit.limitDays) continue;
    if (await db.waitlistNotice.findFirst({ where: { stageId: st.id, kind: "VENCIDA" } })) continue;
    await db.waitlistNotice.create({ data: { entryId: e.id, stageId: st.id, kind: "VENCIDA" } }); n++;
  }
  return n;
}
export async function notices(user: { notifyWaitlist: boolean }, f: { kind?: string; unchecked?: boolean; specialtyId?: string; procedureCode?: string; situation?: string; originUnit?: string; destUnit?: string; patientId?: string } = {}, now = new Date()) {
  if (!user.notifyWaitlist) return [];
  const ns = await db.waitlistNotice.findMany({ where: { ...(f.kind ? { kind: f.kind } : {}), ...(f.unchecked ? { checkedAt: null } : {}) }, orderBy: { createdAt: "desc" } });
  const out = [];
  for (const n of ns) {
    const e = await db.waitlistEntry.findUnique({ where: { id: n.entryId }, include: { patient: true, stages: { orderBy: { at: "desc" }, take: 1 } } });
    if (!e) continue;
    if (f.specialtyId && e.specialtyId !== f.specialtyId) continue; if (f.procedureCode && e.procedureCode !== f.procedureCode) continue; if (f.situation && e.situation !== f.situation) continue;
    if (f.originUnit && e.originUnit !== f.originUnit) continue; if (f.destUnit && e.destUnit !== f.destUnit) continue; if (f.patientId && e.patientId !== f.patientId) continue;
    const st = e.stages[0];
    out.push({ id: n.id, kind: n.kind, checked: !!n.checkedAt, entryId: e.id, stage: st?.situation ?? e.situation, daysSince: st ? Math.floor((now.getTime() - st.at.getTime()) / dayMs) : 0, patient: e.patient.name, procedureCode: e.procedureCode, specialtyId: e.specialtyId });
  }
  return out;
}
export async function checkNotice(id: string, by: string) { await db.waitlistNotice.update({ where: { id }, data: { checkedAt: new Date(), checkedBy: by } }); }

/* ------------------------------ transferência e unificação ------------------------------ */
export async function transferEntry(id: string, to: { specialtyId?: string; procedureCode?: string }, by: string, role: string, justification: string) {
  if (!isRegulator(role)) return { ok: false as const, error: "Apenas a regulação transfere listas de espera." };
  const e = await db.waitlistEntry.findUnique({ where: { id } });
  if (!e || !OPEN.includes(e.status)) return { ok: false as const, error: "Lista inexistente ou encerrada." };
  if (!justification.trim()) return { ok: false as const, error: "Informe a justificativa da transferência." };
  if ((e.kind === "CONSULTA") !== !!to.specialtyId) return { ok: false as const, error: "A transferência deve manter o tipo da lista (consulta ou procedimento/exame)." };
  const from = { specialtyId: e.specialtyId, procedureCode: e.procedureCode };
  await db.waitlistEntry.update({ where: { id }, data: { specialtyId: to.specialtyId ?? e.specialtyId, procedureCode: to.procedureCode ?? e.procedureCode } });
  const r = await moveStage(id, { situation: "Transferida", by, role, justification, observation: JSON.stringify({ origem: from, destino: to }) });
  return r.ok ? { ok: true as const, from, to } : r;
}
export async function transferTrail(id: string) {
  const st = await db.waitlistStage.findMany({ where: { entryId: id, situation: "Transferida" }, orderBy: { at: "asc" } });
  return st.map((s) => ({ at: s.at, by: s.responsible, ...(JSON.parse(s.observation ?? "{}") as { origem?: unknown; destino?: unknown }) }));
}
export async function unifyEntries(ids: string[], o: { base: "OLDEST" | "NEWEST"; destination: { specialtyId?: string; procedureCode?: string }; by: string }) {
  const es = await db.waitlistEntry.findMany({ where: { id: { in: ids } } });
  if (es.length < 2) return { ok: false as const, error: "Selecione ao menos duas listas." };
  if (new Set(es.map((e) => e.patientId)).size > 1) return { ok: false as const, error: "A unificação é restrita ao mesmo paciente." };
  if (es.some((e) => !OPEN.includes(e.status))) return { ok: false as const, error: "Há listas já encerradas na seleção." };
  const sorted = [...es].sort((a, b) => a.requestedAt.getTime() - b.requestedAt.getTime());
  const base = o.base === "OLDEST" ? sorted[0] : sorted[sorted.length - 1];
  const keep = base;
  await db.waitlistEntry.update({ where: { id: keep.id }, data: { specialtyId: o.destination.specialtyId ?? null, procedureCode: o.destination.procedureCode ?? null, kind: o.destination.specialtyId ? "CONSULTA" : keep.kind === "CONSULTA" ? "EXAME" : keep.kind } });
  for (const e of es.filter((x) => x.id !== keep.id)) {
    await db.waitlistEntry.update({ where: { id: e.id }, data: { status: "CANCELADO", situation: "Unificada", unifiedInto: keep.id } });
    await db.waitlistStage.create({ data: { entryId: e.id, situation: "Unificada", responsible: o.by, priority: e.priority, condition: "CANCELADO", justification: `Unificada na lista ${keep.id} (base: ${o.base === "OLDEST" ? "mais antiga" : "mais recente"})` } });
  }
  await db.waitlistStage.create({ data: { entryId: keep.id, situation: "Retorno à lista", responsible: o.by, priority: keep.priority, condition: "AGUARDANDO", justification: `Unificação de ${es.length} listas` } });
  return { ok: true as const, keptId: keep.id };
}
export async function findPatientEntries(patientId: string, f: { specialtyIds?: string[]; procedureCodes?: string[] }) {
  return db.waitlistEntry.findMany({ where: { patientId, status: { in: OPEN }, OR: [{ specialtyId: { in: f.specialtyIds ?? [] } }, { procedureCode: { in: f.procedureCodes ?? [] } }] } });
}

/* ------------------------------ agendamento a partir da lista ------------------------------ */
const groupPrefix = (code?: string | null) => (code ? code.slice(0, 4) : "");
export async function pendingSameGroup(entryId: string) {
  const e = await db.waitlistEntry.findUnique({ where: { id: entryId } });
  if (!e?.procedureCode) return [];
  const g = await db.procedureGroup.findFirst({ where: { codes: { contains: e.procedureCode } } });
  const prefix = g?.prefix ?? groupPrefix(e.procedureCode);
  return db.waitlistEntry.findMany({ where: { patientId: e.patientId, status: { in: OPEN }, id: { not: e.id }, procedureCode: { startsWith: prefix } } });
}
/** Dados da solicitação que preenchem a tela de agendamento (429, 379). */
export async function bookingPrefill(entryId: string) {
  const e = await db.waitlistEntry.findUnique({ where: { id: entryId }, include: { patient: true } });
  if (!e) return null;
  return { patientId: e.patientId, patientName: e.patient.name, specialtyId: e.specialtyId, procedureCode: e.procedureCode, originUnit: e.originUnit, destUnit: e.destUnit, priority: e.priority, requesterId: e.requesterId, sessions: e.sessions };
}
export async function scheduleFromEntry(entryId: string, agendaId: string, time: string, by: string, role: string, opts: { originMode?: "KEEP" | "CENTRAL" } = {}) {
  const e = await db.waitlistEntry.findUnique({ where: { id: entryId } });
  if (!e || !OPEN.includes(e.status)) return { ok: false as const, errors: ["Lista inexistente ou já encerrada."] };
  if (e.kind !== "CONSULTA" && !e.procedureCode) return { ok: false as const, errors: ["Lista sem procedimento definido."] };
  const ag = await db.agenda.findUnique({ where: { id: agendaId } });
  if (!ag) return { ok: false as const, errors: ["Agenda inexistente."] };
  if (e.specialtyId && ag.specialtyId !== e.specialtyId) return { ok: false as const, errors: ["A agenda é de outra especialidade."] };
  if (e.destUnit && ag.unitId !== e.destUnit) return { ok: false as const, errors: ["A lista está direcionada a outra unidade de atendimento."] };
  const r = await bookAppointment({ agendaId, time, patientId: e.patientId, role, by, priority: e.priority, procedureCode: e.procedureCode ?? undefined, originUnitId: opts.originMode === "CENTRAL" ? null : e.originUnit });
  if (!r.ok) return { ok: false as const, errors: r.errors };
  await db.waitlistEntry.update({ where: { id: entryId }, data: { status: "AGENDADO", situation: "Agendada", prevStatus: e.status, appointmentId: r.appointment.id, updatedAt: new Date() } });
  await db.waitlistStage.create({ data: { entryId, situation: "Agendada", responsible: by, priority: e.priority, condition: "AGENDADO", observation: JSON.stringify({ agendaId, data: ag.date.toISOString().slice(0, 10), hora: time, protocolo: r.appointment.notes, unidade: ag.unitId }) } });
  // baixa das demais listas do mesmo grupo SIGTAP
  const linked: string[] = [];
  for (const o of await pendingSameGroup(entryId)) {
    await db.waitlistEntry.update({ where: { id: o.id }, data: { status: "BAIXADO", situation: "Baixa por agendamento", prevStatus: o.status, appointmentId: r.appointment.id } });
    await db.waitlistStage.create({ data: { entryId: o.id, situation: "Baixa por agendamento", responsible: by, priority: o.priority, condition: "BAIXADO", justification: `Baixa por agendamento da lista ${entryId} (mesmo grupo SIGTAP)` } });
    linked.push(o.id);
  }
  return { ok: true as const, appointment: r.appointment, linked };
}
export async function linkedEntries(appointmentId: string) { return db.waitlistEntry.findMany({ where: { appointmentId } }); }
export { restoreWaitlistForAppointment };

export async function autoSchedule(o: { by: string; onlyRegulated?: boolean; protocolId?: string; specialtyId?: string; originMode?: "KEEP" | "CENTRAL"; max?: number }) {
  const entries = (await listEntries({ status: o.onlyRegulated ? "REGULADO" : undefined, protocolId: o.protocolId, specialtyId: o.specialtyId })).filter((e) => OPEN.includes(e.status) && e.kind === "CONSULTA" && e.specialtyId);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let done = 0, tried = 0;
  for (const e of entries.slice(0, o.max ?? 50)) {
    tried++;
    const ags = await db.agenda.findMany({ where: { specialtyId: e.specialtyId!, date: { gte: today }, status: "ATIVA", ...(e.destUnit ? { unitId: e.destUnit } : {}) }, include: { appointments: true, reserves: true }, orderBy: [{ date: "asc" }, { startTime: "asc" }], take: 30 });
    let ok = false, msg = "Sem vagas disponíveis nas agendas da especialidade.";
    for (const a of ags) {
      const taken = new Set(a.appointments.filter((x) => x.status !== "CANCELADO").map((x) => x.time)); const res = new Set(a.reserves.map((r) => r.time));
      const times = slotTimes(a.startTime, a.slots - a.reserved, a.intervalMin).filter((t) => !taken.has(t) && !res.has(t));
      for (const t of times.slice(0, 2)) { const r = await scheduleFromEntry(e.id, a.id, t, o.by, "ADMIN", { originMode: o.originMode }); if (r.ok) { ok = true; msg = `Agendado em ${a.date.toISOString().slice(0, 10)} às ${t}.`; break; } msg = r.errors.join(" "); }
      if (ok) break;
    }
    await db.autoScheduleLog.create({ data: { entryId: e.id, ok, message: msg, by: o.by } });
    if (ok) done++;
  }
  return { tried, scheduled: done };
}
export async function autoScheduleReport() {
  const logs = await db.autoScheduleLog.findMany({ orderBy: { at: "desc" }, take: 200 });
  return { total: logs.length, ok: logs.filter((l) => l.ok).length, failed: logs.filter((l) => !l.ok).length, logs };
}

/* ------------------------------ grupos, exames compostos e solicitantes ------------------------------ */
export async function createGroup(name: string, prefix?: string, codes?: string[]) { return db.procedureGroup.create({ data: { name, prefix: prefix ?? null, codes: codes?.join(",") ?? null } }); }
export async function proceduresInGroup(groupId: string) {
  const g = await db.procedureGroup.findUnique({ where: { id: groupId } }); if (!g) return [];
  const all = await db.procedure.findMany();
  return all.filter((p) => (g.prefix && p.code.startsWith(g.prefix)) || csv(g.codes).includes(p.code));
}
export async function composeExam(name: string, items: { code: string; qty: number }[]) {
  const procs = await db.procedure.findMany({ where: { code: { in: items.map((i) => i.code) } } });
  const missing = items.filter((i) => !procs.find((p) => p.code === i.code)); if (missing.length) return { ok: false as const, error: `Procedimento(s) SIGTAP inexistente(s): ${missing.map((m) => m.code).join(", ")}` };
  const value = items.reduce((s, i) => s + (procs.find((p) => p.code === i.code)?.value ?? 0) * i.qty, 0);
  const e = await db.examComposition.create({ data: { name, items: JSON.stringify(items) } });
  return { ok: true as const, exam: e, value: Math.round(value * 100) / 100 };
}
export async function createRequester(r: { name: string; council?: string; specialtyId?: string; unitId?: string }) { return db.requester.create({ data: r }); }

/* ------------------------------ comprovantes e laudos ------------------------------ */
export async function waitlistVoucher(entryId: string) {
  const e = await db.waitlistEntry.findUnique({ where: { id: entryId }, include: { patient: true } });
  if (!e) return null;
  const [spec, proc, pr] = await Promise.all([e.specialtyId ? db.specialty.findUnique({ where: { id: e.specialtyId } }) : null, e.procedureCode ? db.procedure.findUnique({ where: { code: e.procedureCode } }) : null, e.protocolId ? db.accessProtocol.findUnique({ where: { id: e.protocolId } }) : null]);
  const pos = (await listEntries({ specialtyId: e.specialtyId ?? undefined, procedureCode: e.procedureCode ?? undefined })).find((x) => x.id === e.id)?.position ?? 0;
  return { id: e.id, patient: e.patient.name, cns: e.patient.cns, destino: spec?.name ?? proc?.name ?? "-", protocolo: pr?.name ?? "Sem protocolo", prioridade: e.priority, posicao: pos, solicitadoEm: e.requestedAt, situacao: e.situation };
}
export function laudoView(entry: { laudoType: string; laudo: string | null }) {
  if (entry.laudoType === "NENHUM" || !entry.laudo) return null;
  const f = JSON.parse(entry.laudo) as Record<string, string>;
  return { titulo: entry.laudoType === "AIH" ? "Laudo para Solicitação de Internação Hospitalar (AIH)" : "Laudo para Solicitação de Procedimento de Alta Complexidade (APAC)", campos: Object.entries(f) };
}
