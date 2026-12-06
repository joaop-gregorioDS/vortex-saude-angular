import { db, getSetting, getSettingNum, setSetting } from "./db";
import { slotTimes } from "./scheduling";
import * as core from "./agendaCore";
import * as ops from "./agendaOps";
import { isRegulator } from "./waitlistCore";

/**
 * Agendamento — 4ª parte (onda 28): anexos obrigatórios por CBO/procedimento com reutilização, salas compartilhadas, reservas por período/turno/dia da semana,
 * limite mensal em valor por procedimento, exame principal com vinculados, vários procedimentos por unidade, histórico do usuário, local e-SUS,
 * aviso e critérios do regulador e relatório de exames por unidade.
 */
type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });
const csv = (v?: string | null) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/* ------------------------------ anexos ------------------------------ */
export async function setAttachmentRule(o: { cbo?: string; procedureCode?: string; docType: string; required?: boolean }) {
  if (!o.docType.trim()) return fail("Informe o tipo de documento."); if (!o.cbo && !o.procedureCode) return fail("Informe o CBO-S ou o procedimento/exame.");
  if (o.procedureCode && !(await db.procedure.findUnique({ where: { code: o.procedureCode } }))) return fail("Procedimento/exame inexistente.");
  const where = { cbo: o.cbo || null, procedureCode: o.procedureCode || null, docType: o.docType.trim() }; const cur = await db.attachmentRule.findFirst({ where });
  const rule = cur ? await db.attachmentRule.update({ where: { id: cur.id }, data: { required: o.required ?? true } }) : await db.attachmentRule.create({ data: { ...where, required: o.required ?? true } }); return { ok: true as const, rule };
}
export async function removeAttachmentRule(id: string) { const n = await db.attachmentRule.deleteMany({ where: { id } }); return n.count ? { ok: true as const } : fail("Regra inexistente."); }
/** Documentos permitidos e obrigatórios para o CBO-S e/ou procedimento. */
export async function docRules(q: { cbo?: string | null; procedureCode?: string | null }) {
  const rs = await db.attachmentRule.findMany({ orderBy: { id: "asc" } }); const hit = rs.filter((r) => (q.cbo && r.cbo === q.cbo) || (q.procedureCode && r.procedureCode === q.procedureCode));
  const m = new Map<string, boolean>(); for (const r of hit) m.set(r.docType, (m.get(r.docType) ?? false) || r.required); return [...m].map(([docType, required]) => ({ docType, required }));
}
export async function addAttachment(o: { patientId: string; docType: string; name: string; mime: string; dataUrl: string; restricted?: string[] }) {
  if (!(await db.patient.findUnique({ where: { id: o.patientId } }))) return fail("Paciente não encontrado."); if (!o.docType.trim()) return fail("Informe o tipo do documento.");
  if (!core.attachmentAllowed(o.name)) return fail("Arquivo não permitido: só são aceitos imagens (jpg, png) e documentos (pdf); .exe, .dll, .zip e similares são recusados.");
  if (!o.dataUrl.startsWith("data:")) return fail("Arquivo inválido."); if (o.dataUrl.length > 7_000_000) return fail("Arquivo acima do limite de 5 MB.");
  return { ok: true as const, attachment: await db.attachment.create({ data: { patientId: o.patientId, docType: o.docType.trim(), name: o.name, mime: o.mime, dataUrl: o.dataUrl, restricted: o.restricted?.length ? o.restricted.join(",") : null } }) };
}
/** Reutiliza o anexo já cadastrado em outro agendamento/lista de espera (vínculo, sem duplicar o arquivo). */
export async function linkAttachment(attachmentId: string, ownerType: "APPOINTMENT" | "WAITLIST", ownerId: string) {
  const a = await db.attachment.findUnique({ where: { id: attachmentId } }); if (!a) return fail("Anexo inexistente.");
  const owner = ownerType === "APPOINTMENT" ? await db.appointment.findUnique({ where: { id: ownerId } }) : await db.waitlistEntry.findUnique({ where: { id: ownerId } }); if (!owner) return fail(ownerType === "APPOINTMENT" ? "Agendamento inexistente." : "Lista de espera inexistente.");
  if (owner.patientId !== a.patientId) return fail("O anexo pertence a outro usuário.");
  await db.attachmentLink.upsert({ where: { attachmentId_ownerType_ownerId: { attachmentId, ownerType, ownerId } }, update: {}, create: { attachmentId, ownerType, ownerId } }); return { ok: true as const };
}
export async function unlinkAttachment(attachmentId: string, ownerType: string, ownerId: string) { const n = await db.attachmentLink.deleteMany({ where: { attachmentId, ownerType, ownerId } }); return n.count ? { ok: true as const } : fail("Vínculo inexistente."); }
/** Anexos do usuário com localização (em quais agendamentos/listas estão vinculados) e histórico. */
export async function patientAttachments(patientId: string) {
  const as = await db.attachment.findMany({ where: { patientId }, orderBy: { at: "desc" } }); const links = await db.attachmentLink.findMany({ where: { attachmentId: { in: as.map((a) => a.id) } }, orderBy: { at: "asc" } });
  const aps = new Map((await db.appointment.findMany({ where: { id: { in: links.filter((l) => l.ownerType === "APPOINTMENT").map((l) => l.ownerId) } }, include: { agenda: { include: { specialty: true } } } })).map((x) => [x.id, x])); const wl = new Map((await db.waitlistEntry.findMany({ where: { id: { in: links.filter((l) => l.ownerType === "WAITLIST").map((l) => l.ownerId) } } })).map((x) => [x.id, x]));
  return as.map((a) => ({ id: a.id, docType: a.docType, name: a.name, mime: a.mime, at: a.at, links: links.filter((l) => l.attachmentId === a.id).map((l) => { if (l.ownerType === "APPOINTMENT") { const x = aps.get(l.ownerId); return { ownerType: l.ownerType, ownerId: l.ownerId, at: l.at, where: x ? `Agendamento de ${ymd(x.date).split("-").reverse().join("/")} ${x.time}${x.agenda ? ` — ${x.agenda.specialty.name}` : ""}` : "Agendamento removido" }; } const w = wl.get(l.ownerId); return { ownerType: l.ownerType, ownerId: l.ownerId, at: l.at, where: w ? `Lista de espera (${w.kind.toLowerCase()}) — ${w.situation}` : "Lista removida" }; }) }));
}
/** Tipos de documento obrigatórios (CBO-S/procedimento) que o usuário ainda não possui. */
export async function missingDocs(patientId: string, q: { cbo?: string | null; procedureCode?: string | null }) {
  const req = (await docRules(q)).filter((r) => r.required); if (!req.length) return [];
  const have = new Set((await db.attachment.findMany({ where: { patientId }, select: { docType: true } })).map((a) => a.docType)); return req.filter((r) => !have.has(r.docType)).map((r) => r.docType);
}

/* ------------------------------ salas ------------------------------ */
export async function addRoom(o: { unitId: string; name: string; kind?: string }) {
  if (!(await db.unit.findUnique({ where: { id: o.unitId } }))) return fail("Unidade inexistente."); if (!o.name.trim()) return fail("Informe o nome da sala."); const kind = o.kind || "AMBULATORIO"; if (!["CLASSIFICACAO", "AMBULATORIO"].includes(kind)) return fail("Tipo de sala inválido (CLASSIFICACAO ou AMBULATORIO).");
  if (await db.room.findUnique({ where: { unitId_name: { unitId: o.unitId, name: o.name.trim() } } })) return fail("Já existe uma sala com este nome na unidade."); return { ok: true as const, room: await db.room.create({ data: { unitId: o.unitId, name: o.name.trim(), kind } }) };
}
export async function setRoomActive(id: string, active: boolean) { const n = await db.room.updateMany({ where: { id }, data: { active } }); return n.count ? { ok: true as const } : fail("Sala inexistente."); }
const span = (a: { startTime: string; slots: number; intervalMin: number }) => [mins(a.startTime), mins(a.startTime) + a.slots * a.intervalMin] as const;
/** Vincula a agenda à sala: vários profissionais podem usar a mesma sala, desde que em horários que não se sobreponham. */
export async function assignRoom(agendaId: string, roomId: string) {
  const a = await db.agenda.findUnique({ where: { id: agendaId }, include: { professional: true } }); if (!a) return fail("Agenda inexistente."); const r = await db.room.findUnique({ where: { id: roomId } }); if (!r || !r.active) return fail("Sala inexistente ou inativa."); if (r.unitId !== a.unitId) return fail("A sala pertence a outra unidade.");
  const [s, e] = span(a); const others = await db.agenda.findMany({ where: { roomId, id: { not: a.id }, date: { gte: dayStart(a.date), lt: addDays(dayStart(a.date), 1) }, status: "ATIVA" }, include: { professional: true } });
  for (const o of others) { const [os, oe] = span(o); if (s < oe && os < e) return fail(`Sala ocupada por ${o.professional.name} das ${hhmm(os)} às ${hhmm(oe)}.`); }
  await db.agenda.update({ where: { id: a.id }, data: { roomId, room: r.name } }); return { ok: true as const };
}
export async function roomSchedule(roomId: string, date: Date) {
  const as = await db.agenda.findMany({ where: { roomId, date: { gte: dayStart(date), lt: addDays(dayStart(date), 1) } }, include: { professional: true, specialty: true }, orderBy: { startTime: "asc" } });
  return as.map((a) => { const [s, e] = span(a); return { agendaId: a.id, professional: a.professional.name, specialty: a.specialty.name, from: hhmm(s), to: hhmm(e) }; });
}

/* ------------------------------ reservas por período, turno e dia da semana ------------------------------ */
export async function reserveByPattern(o: { reasonId: string; from: Date; to: Date; weekdays?: number[]; turn?: string; specialtyId?: string; professionalId?: string; unitId?: string; roles?: string[]; perAgenda?: number }) {
  const reason = await db.reserveReason.findUnique({ where: { id: o.reasonId } }); if (!reason || !reason.active) return fail("Motivo de reserva inexistente ou inativo."); if (o.to.getTime() < o.from.getTime()) return fail("Período inválido: a data final é anterior à inicial.");
  if (o.turn && !["MANHA", "TARDE", "NOITE"].includes(o.turn)) return fail("Turno inválido."); if ((o.weekdays ?? []).some((w) => !Number.isInteger(w) || w < 0 || w > 6)) return fail("Dia da semana inválido (0 a 6)."); if (o.perAgenda != null && (!Number.isInteger(o.perAgenda) || o.perAgenda < 1)) return fail("Quantidade por agenda inválida.");
  const as = await db.agenda.findMany({ where: { date: { gte: dayStart(o.from), lt: addDays(dayStart(o.to), 1) }, status: "ATIVA", ...(o.specialtyId ? { specialtyId: o.specialtyId } : {}), ...(o.professionalId ? { professionalId: o.professionalId } : {}), ...(o.unitId ? { unitId: o.unitId } : {}) }, include: { appointments: true, reserves: true } });
  const turnOf = (t: string) => (t < "12:00" ? "MANHA" : t < "18:00" ? "TARDE" : "NOITE"); let reserved = 0, agendas = 0;
  for (const a of as) {
    if (o.weekdays?.length && !o.weekdays.includes(a.date.getDay())) continue; const taken = new Set([...a.appointments.filter((x) => x.status !== "CANCELADO").map((x) => x.time), ...a.reserves.map((r) => r.time)]);
    const times = slotTimes(a.startTime, a.slots, a.intervalMin).filter((t) => (!o.turn || turnOf(t) === o.turn) && !taken.has(t)).slice(0, o.perAgenda ?? 999); if (!times.length) continue;
    for (const t of times) await db.agendaReserve.create({ data: { agendaId: a.id, time: t, reasonId: reason.id, roles: o.roles?.length ? o.roles.join(",") : null } }); reserved += times.length; agendas++;
  }
  return { ok: true as const, agendas, reserved };
}

/* ------------------------------ limite mensal em valor por procedimento ------------------------------ */
export async function setProcedureLimit(o: { procedureCode: string; month: string; limitValue: number }) {
  if (!(await db.procedure.findUnique({ where: { code: o.procedureCode } }))) return fail("Procedimento/exame inexistente."); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.month)) return fail("Competência inválida (AAAA-MM)."); if (!Number.isFinite(o.limitValue) || o.limitValue <= 0) return fail("Informe um limite em valor maior que zero.");
  await db.procedureLimit.upsert({ where: { procedureCode_month: { procedureCode: o.procedureCode, month: o.month } }, update: { limitValue: o.limitValue }, create: { procedureCode: o.procedureCode, month: o.month, limitValue: o.limitValue } }); return { ok: true as const };
}
export const limitFor = (procedureCode: string, month: string) => db.procedureLimit.findUnique({ where: { procedureCode_month: { procedureCode, month } } });
export async function consumeLimit(ap: { procedureCode: string | null; date: Date; chargeValue: number | null }) { if (ap.procedureCode && ap.chargeValue) await db.procedureLimit.updateMany({ where: { procedureCode: ap.procedureCode, month: ymd(ap.date).slice(0, 7) }, data: { usedValue: { increment: ap.chargeValue } } }); }
export async function releaseLimit(ap: { procedureCode: string | null; date: Date; chargeValue: number | null }) { if (!ap.procedureCode || !ap.chargeValue) return; const l = await limitFor(ap.procedureCode, ymd(ap.date).slice(0, 7)); if (l) await db.procedureLimit.update({ where: { id: l.id }, data: { usedValue: Math.max(0, Math.round((l.usedValue - ap.chargeValue) * 100) / 100) } }); }

/* ------------------------------ exame principal e vinculados / vários procedimentos ------------------------------ */
export async function linkProcedures(mainCode: string, linkedCode: string) {
  if (mainCode === linkedCode) return fail("O exame vinculado deve ser diferente do principal."); for (const c of [mainCode, linkedCode]) if (!(await db.procedure.findUnique({ where: { code: c } }))) return fail(`Procedimento/exame inexistente: ${c}.`);
  await db.linkedProcedure.upsert({ where: { mainCode_linkedCode: { mainCode, linkedCode } }, update: {}, create: { mainCode, linkedCode } }); return { ok: true as const };
}
export const linkedOf = async (mainCode: string) => (await db.linkedProcedure.findMany({ where: { mainCode }, orderBy: { id: "asc" } })).map((l) => l.linkedCode);
/** Agenda o exame principal e os vinculados em horários seguidos da mesma agenda; tudo ou nada. */
export async function bookExamWithLinked(o: { patientId: string; mainCode: string; agendaId: string; time: string; originUnitId?: string | null; role?: string; by?: string }) {
  const codes = [o.mainCode, ...(await linkedOf(o.mainCode))]; const { times } = await ops.freeTimes(o.agendaId); const i = times.indexOf(o.time); if (i < 0) return fail("O horário informado não está disponível."); const slots = times.slice(i); if (slots.length < codes.length) return fail(`A agenda não tem ${codes.length} horários livres para o exame principal e os vinculados.`);
  const groupId = `EXL-${Date.now().toString(36).toUpperCase()}`; const done: string[] = [];
  for (let k = 0; k < codes.length; k++) { const r = await core.bookAppointment({ agendaId: o.agendaId, time: slots[k], patientId: o.patientId, procedureCode: codes[k], originUnitId: o.originUnitId ?? null, role: o.role ?? "ADMIN", by: o.by, groupId }); if (!r.ok) { for (const id of done) await core.cancelAppointment(id, { reason: "Agendamento do exame principal desfeito: vinculado sem vaga.", by: o.by, enforceDeadline: false, returnToWaitlist: false }); return fail(`${codes[k]}: ${r.errors.join(" ")}`); } done.push(r.appointment.id); }
  return { ok: true as const, groupId, appointmentIds: done };
}
/** Procedimentos que a unidade pode realizar (lista vazia = todos). */
export async function proceduresForUnit(unitId: string) { const rows = await db.unitProcedure.findMany({ where: { unitId } }); return db.procedure.findMany({ where: rows.length ? { code: { in: rows.map((r) => r.procedureCode) } } : { kind: { in: ["EXAME", "PROCEDIMENTO"] } }, orderBy: { name: "asc" } }); }
/** Registra vários procedimentos/exames de uma vez na unidade de atendimento informada; se algum não tiver vaga, nenhum é agendado. */
export async function bookMultiple(o: { patientId: string; codes: string[]; unitId: string; originUnitId?: string | null; from?: Date; role?: string; by?: string }) {
  const codes = [...new Set(o.codes)]; if (!codes.length) return fail("Escolha ao menos um procedimento/exame."); const done: string[] = [];
  for (const code of codes) {
    let ok = false; for (const a of await ops.compatibleAgendas({ unitId: o.unitId, from: o.from })) { const { times } = await ops.freeTimes(a.id); for (const t of times) { const r = await core.bookAppointment({ agendaId: a.id, time: t, patientId: o.patientId, procedureCode: code, originUnitId: o.originUnitId ?? null, role: o.role ?? "ADMIN", by: o.by }); if (r.ok) { done.push(r.appointment.id); ok = true; } break; } if (ok) break; }
    if (!ok) { for (const id of done) await core.cancelAppointment(id, { reason: "Agendamento múltiplo desfeito: procedimento sem vaga na unidade.", by: o.by, enforceDeadline: false, returnToWaitlist: false }); return fail(`Sem vaga na unidade para o procedimento/exame ${code}; nenhum agendamento foi feito.`); }
  }
  return { ok: true as const, appointmentIds: done };
}
/** Unidades de atendimento que têm vaga para todos os procedimentos/exames informados (sem paciente definido). */
export async function unitsWithAvailability(codes: string[], from = new Date()) {
  const reg = await import("./agendaReg"); const units = await db.unit.findMany({ orderBy: { name: "asc" } }); const out: { unitId: string; unit: string; first: { code: string; date: string; time: string }[] }[] = [];
  for (const u of units) {
    const first: { code: string; date: string; time: string }[] = []; let all = true;
    for (const code of codes) { if (!(await (await import("./cfgCore")).unitAllowsProcedure(u.id, code))) { all = false; break; } let hit: { date: string; time: string } | null = null; for (const a of await ops.compatibleAgendas({ unitId: u.id, from })) { const { times } = await ops.freeTimes(a.id); for (const t of times) { if ((await reg.checkSlotRules({ time: t, patientId: "", procedureCode: code, role: "ADMIN" }, a)).length === 0) { hit = { date: ymd(a.date), time: t }; break; } } if (hit) break; } if (!hit) { all = false; break; } first.push({ code, ...hit }); }
    if (all && codes.length) out.push({ unitId: u.id, unit: u.name, first });
  }
  return out;
}
/** Sobras de procedimentos/exames visíveis pela unidade de origem, por unidade de atendimento e exame. */
export async function leftoverForProcedure(f: { procedureCode: string; originUnitId?: string; unitId?: string; role?: string; from?: Date }) {
  const reg = await import("./agendaReg"); const rows = await ops.leftoverSearch({ unitId: f.unitId, originUnitId: f.originUnitId, role: f.role, from: f.from }); const out = [];
  for (const r of rows) { const times: string[] = []; for (const t of r.times) if ((await reg.checkSlotRules({ time: t, patientId: "", procedureCode: f.procedureCode, role: f.role ?? "ADMIN", originUnitId: f.originUnitId ?? null }, { id: r.agendaId, unitId: (await db.agenda.findUniqueOrThrow({ where: { id: r.agendaId } })).unitId })).length === 0) times.push(t); if (times.length) out.push({ ...r, times, free: times.length }); }
  return out;
}

/* ------------------------------ profissional de acesso, local e-SUS ------------------------------ */
/** Sugere o profissional vinculado ao operador como profissional de atendimento (parametrizável). */
export async function suggestAccessProfessional(userId: string, specialtyId?: string) {
  if ((await getSettingNum("agenda.suggestAccessProf", 0)) !== 1) return null; const u = await db.user.findUnique({ where: { id: userId } }); if (!u?.professionalId) return null; const p = await db.professional.findUnique({ where: { id: u.professionalId } }); if (!p || (specialtyId && p.specialtyId !== specialtyId)) return null;
  return { professionalId: p.id, name: p.name, agendas: await ops.compatibleAgendas({ professionalId: p.id, specialtyId }) };
}
export const ESUS_DEFAULT = ["UBS", "Unidade móvel", "Domicílio", "Escola/Creche", "Associação/Entidade", "CAPS", "Unidade prisional", "Rua", "Outros"];
/** Locais de atendimento e-SUS: padrões do sistema (que podem ser desativados) mais os personalizados. */
export async function esusLocais() { const off = csv(await getSetting("agenda.esusLocais.off")), custom = csv(await getSetting("agenda.esusLocais.custom")); return [...ESUS_DEFAULT.filter((x) => !off.includes(x)), ...custom]; }
export async function addEsusLocal(name: string) { const n = name.trim(); if (!n) return fail("Informe o nome do local."); if ((await esusLocais()).some((x) => x.toLowerCase() === n.toLowerCase())) return fail("Este local já existe."); const off = csv(await getSetting("agenda.esusLocais.off")); const back = ESUS_DEFAULT.find((x) => x.toLowerCase() === n.toLowerCase()); if (back) { await setSetting("agenda.esusLocais.off", off.filter((x) => x !== back).join(",")); return { ok: true as const }; } await setSetting("agenda.esusLocais.custom", [...csv(await getSetting("agenda.esusLocais.custom")), n].join(",")); return { ok: true as const }; }
export async function removeEsusLocal(name: string) { const custom = csv(await getSetting("agenda.esusLocais.custom")); if (custom.includes(name)) { await setSetting("agenda.esusLocais.custom", custom.filter((x) => x !== name).join(",")); return { ok: true as const }; } if (ESUS_DEFAULT.includes(name)) { await setSetting("agenda.esusLocais.off", [...csv(await getSetting("agenda.esusLocais.off")), name].join(",")); return { ok: true as const }; } return fail("Local inexistente."); }

/* ------------------------------ histórico do usuário ------------------------------ */
export async function historyFor(patientId: string, f: { from?: Date; to?: Date } = {}) {
  const on = (await getSettingNum("agenda.historyVoucher", 1)) === 1; const aps = await db.appointment.findMany({ where: { patientId, ...(f.from || f.to ? { date: { ...(f.from ? { gte: dayStart(f.from) } : {}), ...(f.to ? { lt: addDays(dayStart(f.to), 1) } : {}) } } : {}) }, include: { agenda: { include: { specialty: true, professional: true } } }, orderBy: { date: "desc" } });
  const out = []; for (const a of aps) out.push({ id: a.id, date: ymd(a.date), time: a.time, status: a.status, specialty: a.agenda?.specialty.name ?? "—", professional: a.agenda?.professional.name ?? "—", voucher: on && a.status !== "CANCELADO" && (await core.canPrintVoucher(a.id)) });
  const wl = await db.waitlistEntry.findMany({ where: { patientId }, orderBy: { requestedAt: "desc" } }); return { appointments: out, waitlist: wl.map((w) => ({ id: w.id, kind: w.kind, status: w.status, situation: w.situation, voucher: on })) };
}

/* ------------------------------ regulação: aviso, funções do operador, critério e ordem ------------------------------ */
export const CRITERIA_DEFAULT = ["IDOSO", "GESTANTE", "PCD", "CRIANCA", "LACTANTE", "DOENTE_CRONICO"];
export async function setRegRoles(userId: string, roles: string[]) {
  if (!(await db.user.findUnique({ where: { id: userId } }))) return fail("Operador inexistente."); for (const r of roles) if (!["SOLICITANTE", "REGULADOR"].includes(r)) return fail(`Função inválida: ${r}.`);
  await setSetting(`reg.role.${userId}`, roles.length ? roles.join(",") : "-"); return { ok: true as const };
}
/** Funções efetivas do operador: as configuradas ou, sem configuração, as do perfil. */
export async function regRolesOf(user: { id: string; role: string }) { const v = await getSetting(`reg.role.${user.id}`, ""); if (v) return v === "-" ? [] : csv(v); return isRegulator(user.role) ? ["REGULADOR"] : ["SOLICITANTE"]; }
/** Aviso ao entrar no sistema: encaminhamentos aguardando análise do regulador. */
export async function pendingForRegulator(user: { id: string; role: string }) {
  if (!(await regRolesOf(user)).includes("REGULADOR")) return null; const where = { status: "AGUARDANDO", regulatedAt: null } as const; const count = await db.waitlistEntry.count({ where }); if (!count) return null;
  const oldest = await db.waitlistEntry.findFirst({ where, orderBy: { requestedAt: "asc" } }); return { count, oldest: oldest?.requestedAt ?? null };
}
export async function criteriaList() { const v = csv(await getSetting("reg.criteria")); return v.length ? v : CRITERIA_DEFAULT; }
export async function setPriorityCriterion(entryId: string, criterion: string | null, by: string, role: string) {
  if (!isRegulator(role)) return fail("Somente o regulador define o critério adicional de prioridade."); const e = await db.waitlistEntry.findUnique({ where: { id: entryId } }); if (!e) return fail("Lista de espera inexistente.");
  if (criterion && !(await criteriaList()).includes(criterion)) return fail("Critério de prioridade inválido."); await db.waitlistEntry.update({ where: { id: entryId }, data: { priorityCriterion: criterion || null } });
  await db.waitlistStage.create({ data: { entryId, situation: e.situation, responsible: by, priority: e.priority, observation: criterion ? `Critério adicional de prioridade: ${criterion}` : "Critério adicional removido" } }); return { ok: true as const };
}
/** Ordenação individual: a lista recebida passa a ser a ordem de atendimento da fila. */
export async function orderQueue(ids: string[], role: string) {
  if (!isRegulator(role)) return fail("Somente o regulador ordena a fila."); if (new Set(ids).size !== ids.length) return fail("A lista de ordenação tem itens repetidos.");
  const es = await db.waitlistEntry.findMany({ where: { id: { in: ids } } }); if (es.length !== ids.length) return fail("Há solicitações inexistentes na ordenação.");
  for (let i = 0; i < ids.length; i++) await db.waitlistEntry.update({ where: { id: ids[i] }, data: { manualOrder: i + 1 } }); return { ok: true as const };
}
export async function regulationQueue(f: { specialtyId?: string; procedureCode?: string } = {}) {
  const es = await db.waitlistEntry.findMany({ where: { status: "AGUARDANDO", ...(f.specialtyId ? { specialtyId: f.specialtyId } : {}), ...(f.procedureCode ? { procedureCode: f.procedureCode } : {}) }, include: { patient: true } });
  return es.sort((a, b) => (a.manualOrder ?? 1e9) - (b.manualOrder ?? 1e9) || a.priority - b.priority || a.requestedAt.getTime() - b.requestedAt.getTime()).map((e, i) => ({ id: e.id, position: i + 1, patient: e.patient.name, priority: e.priority, criterion: e.priorityCriterion, manualOrder: e.manualOrder, requestedAt: e.requestedAt }));
}

/* ------------------------------ relatório de exames por unidade ------------------------------ */
export async function examAvailabilityReport(f: { from: Date; to: Date }) {
  const as = await db.agenda.findMany({ where: { status: "ATIVA", date: { gte: dayStart(f.from), lt: addDays(dayStart(f.to), 1) } }, include: { appointments: true } }); const rules = await db.slotRule.findMany({ where: { agendaId: { in: as.map((a) => a.id) }, OR: [{ procedureCodes: { not: null } }, { procedureGroupId: { not: null } }] } }); const examAgendas = new Set(rules.map((r) => r.agendaId)); const units = new Map((await db.unit.findMany()).map((u) => [u.id, u.name]));
  const by = new Map<string, { capacity: number; booked: number; blocked: number }>();
  for (const a of as.filter((x) => examAgendas.has(x.id))) { const x = by.get(a.unitId) ?? { capacity: 0, booked: 0, blocked: 0 }; const times = slotTimes(a.startTime, a.slots, a.intervalMin).slice(0, Math.max(0, a.slots - a.reserved)); x.capacity += times.length; const live = a.appointments.filter((p) => p.status !== "CANCELADO" && !p.isEncaixe); x.booked += live.length; for (const t of times) if (await core.blockFor(a, t) && !live.some((p) => p.time === t)) x.blocked++; by.set(a.unitId, x); }
  const rows = [...by].map(([u, x]) => ({ unit: units.get(u) ?? u, capacity: x.capacity, booked: x.booked, blocked: x.blocked, balance: Math.max(0, x.capacity - x.booked - x.blocked) })).sort((a, b) => a.unit.localeCompare(b.unit)); return { rows, total: rows.reduce((s, r) => ({ capacity: s.capacity + r.capacity, booked: s.booked + r.booked, blocked: s.blocked + r.blocked, balance: s.balance + r.balance }), { capacity: 0, booked: 0, blocked: 0, balance: 0 }) };
}
