import { db, getSetting, getSettingNum } from "./db";
import { slotTimes, coveredTimes } from "./scheduling";

/** Núcleo de regras da agenda (onda 1): feriados, bloqueios, encaixes, cotas, vagas reservadas, cancelamento, transferência e substituição. */

const ACTIVE = ["AGENDADO", "CONFIRMADO", "ATENDIDO"];
const dayStart = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const ageAt = (birth: Date, on: Date) => { let a = on.getFullYear() - birth.getFullYear(); const m = on.getMonth() - birth.getMonth(); if (m < 0 || (m === 0 && on.getDate() < birth.getDate())) a--; return a; };
const csv = (v?: string | null) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);

export type Scope = "AGENDAMENTO" | "AUTORIZACAO";

/** Feriado aplicável à data/unidade/escopo; null se a unidade atende normalmente ou a agenda ignora feriados. */
export async function holidayFor(date: Date, unitId: string, scope: Scope = "AGENDAMENTO", ignoreHoliday = false) {
  if (ignoreHoliday) return null;
  const hs = await db.holiday.findMany({ where: { month: date.getMonth() + 1, day: date.getDate() } });
  for (const h of hs) {
    if (h.scope !== "AMBOS" && h.scope !== scope) continue;
    if (csv(h.exceptUnits).includes(unitId)) continue;
    return h;
  }
  return null;
}

/** Bloqueio vigente (total ou parcial por faixa de horário) para a agenda/horário. */
export async function blockFor(agenda: { id: string; professionalId: string; unitId: string; date: Date }, time?: string) {
  const d = dayStart(agenda.date);
  const blocks = await db.agendaBlock.findMany({ where: { dateFrom: { lte: addDays(d, 1) }, dateTo: { gte: d }, OR: [{ agendaId: agenda.id }, { professionalId: agenda.professionalId }, { unitId: agenda.unitId, agendaId: null, professionalId: null }] } });
  return blocks.find((b) => !b.timeFrom || !b.timeTo || !time || (time >= b.timeFrom && time <= b.timeTo)) ?? null;
}

export type Check = { blocks: string[]; warns: string[] };
export type BookInput = { agendaId: string; time: string; patientId: string; role?: string; encaixe?: boolean; originUnitId?: string | null; procedureCode?: string | null; priority?: number; by?: string; sessions?: number; groupId?: string | null; override?: boolean; span?: number; cids?: string[]; reasonId?: string | null; scope?: Scope; riskLevel?: string | null; qty?: number; userGroupId?: string | null; agreementId?: string | null; teamId?: string | null; accessUnitId?: string | null; requesterId?: string | null; auto?: boolean; transfer?: boolean; esusLocal?: string | null };

export async function validateBooking(inp: BookInput): Promise<Check & { agenda: NonNullable<Awaited<ReturnType<typeof loadAgenda>>> | null }> {
  const out: Check & { agenda: Awaited<ReturnType<typeof loadAgenda>> } = { blocks: [], warns: [], agenda: null };
  const a = await loadAgenda(inp.agendaId);
  if (!a) { out.blocks.push("Agenda inexistente."); return out; }
  out.agenda = a;
  const patient = await db.patient.findUnique({ where: { id: inp.patientId } });
  if (!patient) out.blocks.push("Paciente não encontrado.");
  if (a.status === "BLOQUEADA") out.blocks.push("Agenda bloqueada.");
  const authFree = inp.scope === "AUTORIZACAO" && (await getSetting("agenda.authHoliday", "BLOQUEAR")) === "LIVRE";
  const h = authFree ? null : await holidayFor(a.date, a.unitId, inp.scope ?? "AGENDAMENTO", a.ignoreHoliday);
  const encFree = !!inp.encaixe && (await getSetting("agenda.encaixeBlock", "BLOQUEAR")) === "LIVRE";
  if (h && !encFree) out.blocks.push(`Dia bloqueado por feriado: ${h.description}.`);
  const b = await blockFor(a, inp.time);
  if (b && !encFree) out.blocks.push(`Agenda bloqueada (${b.reason})${b.timeFrom ? ` das ${b.timeFrom} às ${b.timeTo}` : ""}.`);
  const times = slotTimes(a.startTime, a.slots, a.intervalMin);
  if (!inp.encaixe && !times.includes(inp.time)) out.blocks.push("Horário inexistente nesta agenda.");
  const occupied = a.appointments.filter((x) => x.status !== "CANCELADO");
  const reserve = a.reserves.find((r) => r.time === inp.time);
  if (reserve) {
    const allowed = csv(reserve.roles);
    if (!allowed.length || !inp.role || !allowed.includes(inp.role)) out.blocks.push(`Vaga reservada (${reserve.reason.name}) — perfil sem permissão para ocupá-la.`);
  }
  if (a.internalOnly && !["ADMIN", "GESTOR", "RECEPCAO", "MEDICO", "ENFERMEIRO", "DENTISTA"].includes(inp.role ?? "")) out.blocks.push("Vagas de uso interno do estabelecimento: perfil sem permissão.");
  if (a.restrictRoles && inp.role && !csv(a.restrictRoles).includes(inp.role)) out.blocks.push("Horário restrito a outro perfil de usuário.");
  if (a.restrictOrigin && (!inp.originUnitId || !csv(a.restrictOrigin).includes(inp.originUnitId))) out.blocks.push("Agenda restrita às unidades de origem autorizadas.");
  if (a.maxDaysAhead != null && a.date.getTime() > addDays(new Date(), a.maxDaysAhead).getTime()) out.blocks.push(`Prazo máximo de ${a.maxDaysAhead} dia(s) para agendamento excedido.`);
  else {
    const g = await getSettingNum("agenda.maxDaysAhead", 0);
    if (g > 0 && a.date.getTime() > addDays(new Date(), g).getTime()) out.blocks.push(`Prazo máximo global de ${g} dia(s) para agendamento excedido.`);
  }
  if (patient) {
    const age = ageAt(patient.birthDate, a.date);
    if (a.minAge != null && age < a.minAge) out.blocks.push(`Idade do paciente (${age}) abaixo do mínimo da agenda (${a.minAge}).`);
    if (a.maxAge != null && age > a.maxAge) out.blocks.push(`Idade do paciente (${age}) acima do máximo da agenda (${a.maxAge}).`);
    if (inp.procedureCode) {
      const pr = await db.procedure.findUnique({ where: { code: inp.procedureCode } });
      if (pr?.minAge != null && age < pr.minAge) out.blocks.push(`Idade incompatível com o procedimento (mínimo ${pr.minAge}).`);
      if (pr?.maxAge != null && age > pr.maxAge) out.blocks.push(`Idade incompatível com o procedimento (máximo ${pr.maxAge}).`);
      if (inp.procedureCode && !(await (await import("./cfgCore")).unitAllowsProcedure(a.unitId, inp.procedureCode))) out.blocks.push("Procedimento não habilitado para a unidade de atendimento.");
      if (pr?.sex && patient.sex && pr.sex !== patient.sex) out.blocks.push("Sexo do paciente incompatível com o procedimento.");
    }
    const openLists = await db.waitlistEntry.count({ where: { patientId: inp.patientId, status: { in: ["AGUARDANDO", "REGULADO"] }, specialtyId: a.specialtyId } });
    if (openLists) out.warns.push(`O paciente possui ${openLists} lista(s) de espera em aberto nesta especialidade.`);
    if (occupied.some((x) => x.patientId === inp.patientId && !(inp.groupId && x.groupId === inp.groupId && inp.groupId.startsWith("EXL-")))) out.blocks.push("O paciente já possui agendamento nesta agenda.");
    const sameDay = await db.appointment.findMany({ where: { patientId: inp.patientId, status: { in: ACTIVE }, date: { gte: dayStart(a.date), lt: addDays(dayStart(a.date), 1) }, NOT: { agendaId: a.id } } });
    if (sameDay.length) out.warns.push(`O paciente já tem ${sameDay.length} outro(s) agendamento(s) neste dia.`);
  }
  if (inp.encaixe) {
    if (!a.allowEncaixe) out.blocks.push("Esta agenda não admite encaixes.");
    const n = occupied.filter((x) => x.isEncaixe).length;
    if (a.encaixeLimited && n >= a.encaixeLimit) out.blocks.push(`Limite de encaixes da agenda atingido (${n}/${a.encaixeLimit}).`);
  } else {
    const span = inp.span ?? 1; if (!Number.isInteger(span) || span < 1 || span > 6) out.blocks.push("Quantidade de vagas do agendamento inválida (1 a 6).");
    else { const cov = coveredTimes(times, occupied.filter((x) => !x.isEncaixe)); const i = times.indexOf(inp.time); const need = i < 0 ? [inp.time] : times.slice(i, i + span); if (i >= 0 && need.length < span) out.blocks.push(`O agendamento ocupa ${span} vagas, mas a agenda termina antes.`); else if (need.some((t) => cov.has(t))) out.blocks.push(span > 1 ? `Uma das ${span} vagas necessárias já está ocupada.` : "Este horário já está ocupado."); }
  }
  // retorno: exige consulta da especialidade no período parametrizado
  if (a.slotType === "RETORNO" && patient) {
    const days = await getSettingNum("agenda.returnDays", 0);
    if (days > 0) { const prior = await db.appointment.count({ where: { patientId: inp.patientId, specialtyId: a.specialtyId, status: { in: ACTIVE }, date: { gte: addDays(dayStart(a.date), -days), lt: addDays(dayStart(a.date), 1) }, OR: [{ agendaId: null }, { agendaId: { not: a.id } }] } }); if (!prior) out.blocks.push(`Retorno bloqueado: o paciente não tem consulta nesta especialidade nos ${days} dia(s) anteriores à data.`); }
  }
  // cotas (por especialidade + profissional + semanal + extras)
  const month = ymd(a.date).slice(0, 7);
  const quotas = await db.quota.findMany({ where: { specialtyId: a.specialtyId, month, status: "ATIVA", OR: [{ professionalId: null }, { professionalId: a.professionalId }] } });
  for (const q of quotas) {
    const cap = q.limitQty + q.extraQty;
    if (q.usedQty >= cap) out.blocks.push(`Cota ${q.label ?? "mensal"} esgotada (${q.usedQty}/${cap}).`);
    else if (q.usedQty >= cap * 0.9) out.warns.push(`Cota ${q.label ?? "mensal"} próxima do limite (${q.usedQty}/${cap}).`);
    if (q.weeklyLimit != null) {
      const ws = dayStart(addDays(a.date, -((a.date.getDay() + 6) % 7)));
      const used = await db.appointment.count({ where: { specialtyId: a.specialtyId, status: { in: ACTIVE }, date: { gte: ws, lt: addDays(ws, 7) }, agenda: q.professionalId ? { professionalId: q.professionalId } : undefined } });
      if (used >= q.weeklyLimit) out.blocks.push(`Limite semanal da cota atingido (${used}/${q.weeklyLimit}).`);
    }
  }
  // CID no agendamento (opcional/obrigatório por parâmetro)
  const cm = await getSetting("agenda.cid", "NAO"); const cids = (inp.cids ?? []).map((c) => c.trim().toUpperCase()).filter(Boolean);
  if (cm === "OBRIGATORIO" && !cids.length) out.blocks.push("Informe ao menos um CID para o agendamento (exigência parametrizada).");
  for (const c of cids) if (!/^[A-TV-Z]\d{2}(\.\d{1,2})?$/.test(c)) out.blocks.push(`CID inválido: ${c}.`);
  // especialidades odontológicas restritas por parâmetro
  if ((await getSettingNum("agenda.blockDental", 0)) === 1) { const sp = await db.specialty.findUnique({ where: { id: a.specialtyId } }); const dental = !!sp && (/^2232/.test(sp.cbo ?? "") || /odont/i.test(sp.name)); const roles = csv(await getSetting("agenda.dentalRoles", "DENTISTA")); if (dental && !(inp.role && roles.includes(inp.role))) out.blocks.push("Especialidade odontológica: seleção não liberada para o perfil neste agendamento."); }
  // outros agendamentos e solicitações do paciente (alerta)
  if (patient) {
    const fut = await db.appointment.findMany({ where: { patientId: inp.patientId, status: { in: ACTIVE }, date: { gte: dayStart(new Date()) }, OR: [{ agendaId: null }, { agendaId: { not: a.id } }] }, orderBy: { date: "asc" }, take: 3 });
    if (fut.length) out.warns.push(`O paciente tem outros agendamentos: ${fut.map((x) => `${ymd(x.date).split("-").reverse().join("/")} ${x.time}`).join(", ")}.`);
    const reqs = await db.schedRequest.count({ where: { patientId: inp.patientId, status: "ABERTA" } }); if (reqs) out.warns.push(`O paciente tem ${reqs} solicitação(ões) de agendamento em aberto.`);
  }
  // disponibilidade financeira: cotas, limite de gastos, contratos e PPI (parametrizável)
  const fm = await getSetting("agenda.funds", "IGNORAR"), fe = (await getSettingNum("agenda.fundsEncaixe", 0)) === 1;
  if (fm !== "IGNORAR" || (inp.encaixe && fe)) {
    const f = await (await import("./agendaCap")).fundsAvailability({ date: a.date, procedureCode: inp.procedureCode ?? null, specialtyId: a.specialtyId, originUnitId: inp.originUnitId ?? null });
    for (const r of f.exhausted) { const msg = `Cota física/financeira indisponível — ${r.label} (${r.source}).`; const block = inp.encaixe ? a.encaixeLimited && (fe || fm === "BLOQUEAR") : fm === "BLOQUEAR"; if (block) out.blocks.push(msg); else out.warns.push(msg); }
  }
  // regras complementares: horários por motivo/procedimento/perfil/origem, risco, convênio, grupo, equipe, limites
  { const r = await (await import("./agendaReg")).checkRules(inp, a); out.blocks.push(...r.blocks.filter((m) => !out.blocks.includes(m))); out.warns.push(...r.warns); }
  return out;
}

async function loadAgenda(id: string) {
  return db.agenda.findUnique({ where: { id }, include: { appointments: true, reserves: { include: { reason: true } } } });
}

/** Cria o agendamento (ou encaixe). Bloqueios só passam com override explícito de perfil autorizado. */
export async function bookAppointment(inp: BookInput) {
  const v = await validateBooking(inp);
  const a = v.agenda;
  if (!a) return { ok: false as const, errors: v.blocks, warns: v.warns };
  const hardOnly = v.blocks.filter((m) => !(inp.override && /Cota|Limite semanal|carência/i.test(m)));
  if (hardOnly.length) return { ok: false as const, errors: hardOnly, warns: v.warns };
  const needAuth = !!inp.encaixe && (await getSettingNum("agenda.encaixeAuthRequired", 1)) === 1;
  const count = await db.appointment.count(); const reg = await import("./agendaReg"); const ex = await reg.bookingExtras(inp, a);
  const ap = await db.appointment.create({ data: { agendaId: a.id, patientId: inp.patientId, unitId: a.unitId, specialtyId: a.specialtyId, procedureCode: inp.procedureCode ?? "0301010072", ...ex.data, date: a.date, time: inp.time, priority: inp.priority ?? 3, createdBy: inp.by, isEncaixe: !!inp.encaixe, encaixeAuth: inp.encaixe ? (needAuth ? "PENDENTE" : "AUTORIZADO") : "NAO_EXIGIDA", originUnitId: inp.originUnitId ?? null, groupId: inp.groupId ?? null, span: inp.span ?? 1, cids: inp.cids?.length ? inp.cids.map((c) => c.trim().toUpperCase()).join(",") : null, notes: `PROTO-${String(count + 1).padStart(6, "0")}` } });
  await bumpQuota(a.specialtyId, a.professionalId, ymd(a.date).slice(0, 7), +1); await reg.consumeAgreementQuota(ex.quota); await (await import("./agendaExt")).consumeLimit(ap);
  try { await (await import("./msgCore")).onAppointmentBooked(ap.id); } catch { /* a mensageria nunca bloqueia o agendamento */ }
  return { ok: true as const, appointment: ap, warns: v.warns, needsAuth: needAuth };
}

async function bumpQuota(specialtyId: string | null, professionalId: string | null, month: string, delta: number) {
  if (!specialtyId) return;
  const qs = await db.quota.findMany({ where: { specialtyId, month, OR: [{ professionalId: null }, { professionalId }] } });
  for (const q of qs) if (delta > 0 || q.usedQty > 0) await db.quota.update({ where: { id: q.id }, data: { usedQty: { increment: delta } } });
}

/** Agendamento em grupo: mesma agenda, vários pacientes, com identificação do grupo. */
export async function bookGroup(agendaId: string, patientIds: string[], times: string[], opts: { role?: string; by?: string } = {}) {
  const groupId = `GRP-${Date.now().toString(36).toUpperCase()}`;
  const done: string[] = []; const errors: string[] = [];
  for (let i = 0; i < patientIds.length; i++) {
    const r = await bookAppointment({ agendaId, time: times[i], patientId: patientIds[i], groupId, ...opts });
    if (r.ok) done.push(r.appointment.id); else errors.push(...r.errors);
  }
  return { groupId, done, errors };
}

/** Autoriza ou nega encaixe pendente. Negado → cancelado com motivo. */
export async function authorizeEncaixe(id: string, approve: boolean, by: string, reason = "") {
  const ap = await db.appointment.findUnique({ where: { id } });
  if (!ap || !ap.isEncaixe) return { ok: false as const, error: "Agendamento não é encaixe." };
  if (approve) { await db.appointment.update({ where: { id }, data: { encaixeAuth: "AUTORIZADO" } }); await ev(id, "ENCAIXE_AUTORIZADO", "Encaixe autorizado", by); return { ok: true as const }; }
  if (!reason.trim()) return { ok: false as const, error: "Informe a justificativa da negativa." };
  await cancelAppointment(id, { reason: `Encaixe não autorizado: ${reason}`, by, returnQuota: true, enforceDeadline: false });
  await db.appointment.update({ where: { id }, data: { encaixeAuth: "NEGADO" } });
  await ev(id, "ENCAIXE_NEGADO", reason, by);
  return { ok: true as const };
}

/** Comprovante só é liberado quando o encaixe estiver autorizado. */
export async function canPrintVoucher(id: string) {
  const ap = await db.appointment.findUnique({ where: { id } });
  if (!ap) return false;
  return !ap.isEncaixe || ap.encaixeAuth === "AUTORIZADO" || ap.encaixeAuth === "NAO_EXIGIDA";
}

export async function ev(appointmentId: string, kind: string, detail: string, by?: string) {
  await db.appointmentEvent.create({ data: { appointmentId, kind, detail, by } });
}

/** Cancelamento com motivo obrigatório, prazo máximo parametrizável e devolução de cota. */
export async function cancelAppointment(id: string, o: { reason: string; by?: string; returnQuota?: boolean; enforceDeadline?: boolean; returnToWaitlist?: boolean }) {
  const ap = await db.appointment.findUnique({ where: { id }, include: { agenda: true } });
  if (!ap) return { ok: false as const, error: "Agendamento inexistente." };
  if (ap.status === "CANCELADO") return { ok: false as const, error: "Já cancelado." };
  if (!o.reason.trim()) return { ok: false as const, error: "Informe o motivo do cancelamento." };
  if (o.enforceDeadline !== false) {
    const min = await getSettingNum("agenda.cancelMinDaysBefore", 0);
    if (min > 0 && ap.date.getTime() - Date.now() < min * 86_400_000) return { ok: false as const, error: `Cancelamento permitido apenas com ${min} dia(s) de antecedência.` };
  }
  await db.appointment.update({ where: { id }, data: { status: "CANCELADO", cancelReason: o.reason, cancelledAt: new Date() } });
  await (await import("./agendaReg")).releaseAgreementQuota(ap); await (await import("./agendaExt")).releaseLimit(ap);
  if (o.returnQuota !== false) await bumpQuota(ap.specialtyId, ap.agenda?.professionalId ?? null, ymd(ap.date).slice(0, 7), -1);
  await ev(id, "CANCELAMENTO", o.reason, o.by);
  const returned = await restoreWaitlistForAppointment(id, o.returnToWaitlist ?? true, o.by);
  try { await (await import("./msgCore")).onAppointmentCancelled(id); } catch { /* a mensageria nunca bloqueia o cancelamento */ }
  return { ok: true as const, returned };
}

/** Ao cancelar um agendamento vinculado à lista de espera, as listas voltam ao estado anterior (se confirmado pelo operador). */
export async function restoreWaitlistForAppointment(appointmentId: string, restore: boolean, by?: string) {
  const es = await db.waitlistEntry.findMany({ where: { appointmentId } });
  if (!restore) return 0;
  for (const e of es) {
    await db.waitlistEntry.update({ where: { id: e.id }, data: { status: e.prevStatus ?? "AGUARDANDO", situation: "Retorno à lista", appointmentId: null, updatedAt: new Date() } });
    await db.waitlistStage.create({ data: { entryId: e.id, situation: "Retorno à lista", responsible: by ?? null, priority: e.priority, condition: e.prevStatus ?? "AGUARDANDO", justification: "Agendamento cancelado: lista restaurada ao estado anterior" } });
  }
  return es.length;
}

export async function cancelBatch(ids: string[], o: { reason: string; by?: string }) {
  let n = 0; const errors: string[] = [];
  for (const id of ids) { const r = await cancelAppointment(id, o); if (r.ok) n++; else errors.push(r.error); }
  return { cancelled: n, errors };
}

/** Transferência para outra agenda/horário/data/unidade, com consistência de especialidade e vaga. */
export async function transferAppointment(id: string, targetAgendaId: string, time: string, by?: string, role?: string) {
  const ap = await db.appointment.findUnique({ where: { id }, include: { agenda: true } });
  if (!ap || ap.status === "CANCELADO") return { ok: false as const, errors: ["Agendamento inexistente ou cancelado."] };
  const target = await loadAgenda(targetAgendaId);
  if (!target) return { ok: false as const, errors: ["Agenda de destino inexistente."] };
  if (ap.specialtyId && target.specialtyId !== ap.specialtyId) return { ok: false as const, errors: ["Transferência bloqueada: a especialidade de destino difere da original."] };
  const v = await validateBooking({ agendaId: targetAgendaId, time, patientId: ap.patientId, role, encaixe: false, procedureCode: ap.procedureCode, originUnitId: ap.originUnitId, reasonId: ap.reasonId, transfer: true });
  const errs = v.blocks.filter((m) => !/já possui agendamento nesta agenda/.test(m) || target.id !== ap.agendaId);
  if (errs.length) return { ok: false as const, errors: errs };
  const from = `${ymd(ap.date)} ${ap.time} (${ap.agendaId})`;
  await db.appointment.update({ where: { id }, data: { agendaId: target.id, date: target.date, time, unitId: target.unitId } });
  if (ymd(ap.date).slice(0, 7) !== ymd(target.date).slice(0, 7)) { await bumpQuota(ap.specialtyId, ap.agenda?.professionalId ?? null, ymd(ap.date).slice(0, 7), -1); await bumpQuota(target.specialtyId, target.professionalId, ymd(target.date).slice(0, 7), +1); }
  await ev(id, "TRANSFERENCIA", `De ${from} para ${ymd(target.date)} ${time} (${target.id})`, by);
  return { ok: true as const };
}

/** Transferência em lote de uma agenda inteira para outra (remanejamento), ocupando horários livres em sequência. */
export async function relocateAgenda(fromId: string, toId: string, by?: string) {
  const from = await loadAgenda(fromId), to = await loadAgenda(toId);
  if (!from || !to) return { moved: 0, errors: ["Agenda inexistente."] };
  const times = slotTimes(to.startTime, to.slots, to.intervalMin).filter((t) => !to.appointments.some((x) => x.time === t && x.status !== "CANCELADO") && !to.reserves.some((r) => r.time === t));
  let moved = 0; const errors: string[] = [];
  for (const ap of from.appointments.filter((x) => x.status !== "CANCELADO")) {
    const t = times.shift();
    if (!t) { errors.push("Sem vagas livres suficientes na agenda de destino."); break; }
    const r = await transferAppointment(ap.id, toId, t, by, "ADMIN");
    if (r.ok) moved++; else errors.push(...r.errors);
  }
  return { moved, errors };
}

/** Substituição do paciente num horário já agendado, com rastreio de quem foi substituído. */
export async function substitutePatient(id: string, newPatientId: string, by?: string, role?: string) {
  const allowed = csv(await getSetting("agenda.substituteRoles", "")); if (allowed.length && !(role && allowed.includes(role))) return { ok: false as const, error: "Substituição de usuários restrita a operadores autorizados." };
  const ap = await db.appointment.findUnique({ where: { id } });
  if (!ap || ap.status === "CANCELADO") return { ok: false as const, error: "Agendamento inexistente ou cancelado." };
  if (ap.status === "ATENDIDO") return { ok: false as const, error: "Não é possível substituir paciente já atendido." };
  if (ap.patientId === newPatientId) return { ok: false as const, error: "O paciente informado já ocupa o horário." };
  await db.appointment.update({ where: { id }, data: { patientId: newPatientId, substitutedPatientId: ap.patientId, substitutedAt: new Date() } });
  await ev(id, "SUBSTITUICAO", `Substituído paciente ${ap.patientId} por ${newPatientId}`, by);
  return { ok: true as const };
}

/** Bloqueio de agenda: total, por período ou faixa de horário; opcionalmente cancela os agendamentos existentes sem excluir dados. */
export async function createBlock(o: { agendaId?: string; professionalId?: string; unitId?: string; dateFrom: Date; dateTo: Date; timeFrom?: string; timeTo?: string; reason: string; cancelExisting?: boolean; by?: string }) {
  if (!o.reason.trim()) return { ok: false as const, error: "Informe o motivo do bloqueio." };
  if (!o.agendaId && !o.professionalId && !o.unitId) return { ok: false as const, error: "Informe agenda, profissional ou unidade." };
  const b = await db.agendaBlock.create({ data: { agendaId: o.agendaId, professionalId: o.professionalId, unitId: o.unitId, dateFrom: dayStart(o.dateFrom), dateTo: dayStart(o.dateTo), timeFrom: o.timeFrom || null, timeTo: o.timeTo || null, reason: o.reason, createdBy: o.by } });
  let cancelled = 0;
  if (o.cancelExisting) {
    const aps = await db.appointment.findMany({ where: { status: { in: ["AGENDADO", "CONFIRMADO"] }, date: { gte: dayStart(o.dateFrom), lt: addDays(dayStart(o.dateTo), 1) }, agenda: { ...(o.agendaId ? { id: o.agendaId } : {}), ...(o.professionalId ? { professionalId: o.professionalId } : {}), ...(o.unitId ? { unitId: o.unitId } : {}) } } });
    for (const ap of aps.filter((x) => !o.timeFrom || !o.timeTo || (x.time >= o.timeFrom && x.time <= o.timeTo))) { const r = await cancelAppointment(ap.id, { reason: `Bloqueio de agenda: ${o.reason}`, by: o.by, enforceDeadline: false }); if (r.ok) cancelled++; }
  }
  return { ok: true as const, block: b, cancelled };
}

/** Calendário mensal: por dia, vagas livres/total e bloqueio/feriado identificado. */
export async function monthCalendar(year: number, month: number, filter: { specialtyId?: string; unitId?: string } = {}) {
  const from = new Date(year, month - 1, 1), to = new Date(year, month, 1);
  const agendas = await db.agenda.findMany({ where: { date: { gte: from, lt: to }, ...(filter.specialtyId ? { specialtyId: filter.specialtyId } : {}), ...(filter.unitId ? { unitId: filter.unitId } : {}) }, include: { appointments: true, professional: true } });
  const days: Record<number, { total: number; free: number; blocked?: string; holiday?: string; professionals: string[] }> = {};
  for (let d = 1; d <= new Date(year, month, 0).getDate(); d++) days[d] = { total: 0, free: 0, professionals: [] };
  for (const a of agendas) {
    const day = a.date.getDate(); const e = days[day];
    const used = a.appointments.filter((x) => x.status !== "CANCELADO").length;
    const h = await holidayFor(a.date, a.unitId, "AGENDAMENTO", a.ignoreHoliday); const b = await blockFor(a);
    if (h) e.holiday = h.description; if (b) e.blocked = b.reason;
    e.total += a.slots - a.reserved; if (!h && !b) e.free += Math.max(0, a.slots - a.reserved - used);
    if (!e.professionals.includes(a.professional.name)) e.professionals.push(a.professional.name);
  }
  return days;
}

/** Vagas "sobra": horários livres de agendas futuras, separados por data/unidade. */
export async function leftoverSlots(unitId?: string) {
  const agendas = await db.agenda.findMany({ where: { date: { gte: dayStart(new Date()) }, ...(unitId ? { unitId } : {}) }, include: { appointments: true, specialty: true, reserves: true }, orderBy: { date: "asc" } });
  return agendas.map((a) => ({ agendaId: a.id, date: ymd(a.date), unitId: a.unitId, specialty: a.specialty.name, free: Math.max(0, a.slots - a.reserved - a.appointments.filter((x) => x.status !== "CANCELADO").length - a.reserves.length) })).filter((x) => x.free > 0);
}

/** Copia agenda para um novo período (datas informadas), sem copiar agendamentos. */
export async function copyAgenda(agendaId: string, dates: Date[]) {
  const a = await db.agenda.findUnique({ where: { id: agendaId } });
  if (!a) return [];
  const { id: _id, ...rest } = a; void _id;
  const created = [];
  for (const d of dates) created.push(await db.agenda.create({ data: { ...rest, date: d, reserved: a.reserved } }));
  return created;
}

/** Copia cota alterando só o período (mês). */
export async function copyQuota(quotaId: string, newMonth: string) {
  const q = await db.quota.findUnique({ where: { id: quotaId } });
  if (!q) return null;
  const { id: _id, usedQty: _u, usedValue: _v, ...rest } = q; void _id; void _u; void _v;
  return db.quota.create({ data: { ...rest, month: newMonth, usedQty: 0, usedValue: 0 } });
}

/** Detecta conflito com outra cota ativa da mesma especialidade/mês/origem ao criar. */
export async function quotaConflicts(specialtyId: string, month: string, originUnit: string, professionalId?: string | null) {
  return db.quota.findMany({ where: { specialtyId, month, originUnit, status: "ATIVA", professionalId: professionalId ?? null } });
}

export function quotaView(q: { limitQty: number; extraQty: number; usedQty: number; limitValue: number; extraValue: number; usedValue: number }) {
  const cap = q.limitQty + q.extraQty, capV = q.limitValue + q.extraValue;
  return { baseQty: q.limitQty, limitQty: cap, extraQty: q.extraQty, usedQty: q.usedQty, availableQty: Math.max(0, cap - q.usedQty), limitValue: capV, usedValue: q.usedValue, availableValue: Math.max(0, capV - q.usedValue), efficiency: cap ? Math.round((q.usedQty / cap) * 1000) / 10 : 0 };
}

/** Distribuição proporcional de vagas/cotas pela população das unidades de origem. */
export function distributeByPopulation(total: number, populations: { unit: string; pop: number }[]) {
  const sum = populations.reduce((s, p) => s + p.pop, 0);
  if (!sum) return populations.map((p) => ({ unit: p.unit, qty: 0 }));
  const raw = populations.map((p) => ({ unit: p.unit, qty: Math.floor((total * p.pop) / sum), rem: (total * p.pop) / sum % 1 }));
  let left = total - raw.reduce((s, r) => s + r.qty, 0);
  for (const r of [...raw].sort((x, y) => y.rem - x.rem)) { if (left <= 0) break; r.qty++; left--; }
  return raw.map((r) => ({ unit: r.unit, qty: r.qty }));
}

/** Relatórios gerenciais da agenda. */
export async function absenteeismReport() {
  const aps = await db.appointment.findMany({ where: { status: { in: ["FALTOU", "ATENDIDO", "CONFIRMADO", "AGENDADO"] } }, include: { agenda: { include: { specialty: true } } } });
  const m = new Map<string, { specialty: string; unitId: string; total: number; faltas: number }>();
  for (const a of aps) { const k = `${a.agenda?.specialty.name}|${a.unitId}`; const e = m.get(k) ?? { specialty: a.agenda?.specialty.name ?? "-", unitId: a.unitId ?? "-", total: 0, faltas: 0 }; e.total++; if (a.status === "FALTOU") e.faltas++; m.set(k, e); }
  return [...m.values()].map((e) => ({ ...e, pct: e.total ? Math.round((e.faltas / e.total) * 1000) / 10 : 0 }));
}
export async function scheduleEfficiency() {
  const ags = await db.agenda.findMany({ include: { appointments: true, specialty: true, professional: true } });
  return ags.map((a) => { const cap = a.slots - a.reserved; const used = a.appointments.filter((x) => x.status !== "CANCELADO").length; return { agendaId: a.id, professional: a.professional.name, specialty: a.specialty.name, date: ymd(a.date), capacity: cap, scheduled: used, cancelled: a.appointments.filter((x) => x.status === "CANCELADO").length, absences: a.appointments.filter((x) => x.status === "FALTOU").length, efficiency: cap ? Math.round((used / cap) * 1000) / 10 : 0 }; });
}
export async function quotaEfficiency() {
  const qs = await db.quota.findMany();
  return qs.map((q) => ({ id: q.id, month: q.month, specialtyId: q.specialtyId, ...quotaView(q) }));
}
export async function blocksReport() {
  const bs = await db.agendaBlock.findMany({ orderBy: { dateFrom: "asc" } });
  const by = new Map<string, number>(); for (const b of bs) by.set(b.professionalId ?? b.agendaId ?? b.unitId ?? "-", (by.get(b.professionalId ?? b.agendaId ?? b.unitId ?? "-") ?? 0) + 1);
  return { blocks: bs, totals: [...by.entries()].map(([k, n]) => ({ key: k, n })) };
}
export async function appointmentsOn(date: Date, professionalId?: string) {
  return db.appointment.findMany({ where: { date: { gte: dayStart(date), lt: addDays(dayStart(date), 1) }, status: { not: "CANCELADO" }, ...(professionalId ? { agenda: { professionalId } } : {}) }, include: { patient: true }, orderBy: { time: "asc" } });
}
export async function appointmentHistory(patientId: string) {
  return db.appointment.findMany({ where: { patientId }, orderBy: { date: "desc" }, include: { agenda: { include: { specialty: true } } } });
}
export async function appointmentEvents(id: string) {
  return db.appointmentEvent.findMany({ where: { appointmentId: id }, orderBy: { at: "asc" } });
}

/** Anexos permitidos nos agendamentos: só imagens e documentos; extensões perigosas são recusadas. */
export function attachmentAllowed(filename: string) {
  const ext = filename.toLowerCase().split(".").pop() ?? "";
  return ["jpg", "jpeg", "png", "pdf"].includes(ext);
}

/** Conversão de endereço em coordenadas é simulada fora deste módulo; aqui só o cálculo de distância (Haversine, km). */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 100) / 100;
}

/** Desbloqueio: remove o bloqueio (os agendamentos cancelados permanecem cancelados e registrados). */
export async function removeBlock(id: string) {
  const b = await db.agendaBlock.findUnique({ where: { id } });
  if (!b) return false;
  await db.agendaBlock.delete({ where: { id } });
  return true;
}
