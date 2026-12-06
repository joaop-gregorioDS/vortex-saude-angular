import { db, getSetting, getSettingNum, setSetting } from "./db";
import { validCPF, onlyDigits } from "./format";
import { validCns } from "./billCore";
import * as core from "./agendaCore";
import * as ops from "./agendaOps";

/**
 * Agendamento — 3ª parte (onda 27): recomendações, motivos de atendimento e regras por horário (procedimentos permitidos, perfil, acesso interno/externo,
 * origem/regional, turno), grupos de usuários, convênios com valor e cota, equipes multidisciplinares, estratificação de risco, limites de autorização,
 * transferência automática, agendamento automático parametrizado, requerentes e relatório de bloqueios.
 */
type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });
const csv = (v?: string | null) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ACTIVE = ["AGENDADO", "CONFIRMADO", "ATENDIDO"];
export const TURNS = ["MANHA", "TARDE", "NOITE"] as const;
export const ACCESS = ["INTERNO", "EXTERNO", "AMBOS"] as const;
export const RISKS = ["NENHUM", "HABITUAL", "INTERMEDIARIO", "ALTO"] as const;
export const turnOf = (t: string) => (t < "12:00" ? "MANHA" : t < "18:00" ? "TARDE" : "NOITE");

/** Campos adicionais aceitos no agendamento (herdados por BookInput). */
export type RegInput = { time: string; patientId: string; role?: string; originUnitId?: string | null; procedureCode?: string | null; reasonId?: string | null; scope?: "AGENDAMENTO" | "AUTORIZACAO"; riskLevel?: string | null; qty?: number; userGroupId?: string | null; agreementId?: string | null; teamId?: string | null; accessUnitId?: string | null; requesterId?: string | null; auto?: boolean; transfer?: boolean; esusLocal?: string | null };
type AgendaLike = { id: string; unitId: string; specialtyId: string; professionalId: string; date: Date };

/* ------------------------------ recomendações ------------------------------ */
export async function addRecommendation(o: { kind: string; text: string; complement?: string; unitId?: string; professionalId?: string; specialtyId?: string; procedureCode?: string }) {
  if (!["CONSULTA", "EXAME", "PROCEDIMENTO"].includes(o.kind)) return fail("Tipo de recomendação inválido.");
  if (!o.text.trim()) return fail("Informe o texto da recomendação.");
  if (o.kind === "CONSULTA" && !(o.unitId || o.professionalId || o.specialtyId)) return fail("A recomendação de consulta exige unidade, profissional ou especialidade.");
  if (o.kind !== "CONSULTA" && !o.procedureCode && !o.unitId) return fail("Informe o procedimento/exame ou a unidade de atendimento.");
  if (o.unitId && !(await db.unit.findUnique({ where: { id: o.unitId } }))) return fail("Unidade inexistente.");
  if (o.professionalId && !(await db.professional.findUnique({ where: { id: o.professionalId } }))) return fail("Profissional inexistente.");
  if (o.specialtyId && !(await db.specialty.findUnique({ where: { id: o.specialtyId } }))) return fail("Especialidade inexistente.");
  if (o.procedureCode && !(await db.procedure.findUnique({ where: { code: o.procedureCode } }))) return fail("Procedimento/exame inexistente.");
  return { ok: true as const, recommendation: await db.scheduleRecommendation.create({ data: { kind: o.kind, text: o.text.trim(), complement: o.complement?.trim() || null, unitId: o.unitId || null, professionalId: o.professionalId || null, specialtyId: o.specialtyId || null, procedureCode: o.procedureCode || null } }) };
}
/** Complementa (ou limpa) a recomendação cadastrada — usado para exames. */
export async function complementRecommendation(id: string, complement: string) {
  const r = await db.scheduleRecommendation.findUnique({ where: { id } }); if (!r) return fail("Recomendação inexistente.");
  if (!complement.trim()) return fail("Informe o complemento da recomendação.");
  await db.scheduleRecommendation.update({ where: { id }, data: { complement: complement.trim() } }); return { ok: true as const };
}
export async function setRecommendationActive(id: string, active: boolean) { const n = await db.scheduleRecommendation.updateMany({ where: { id }, data: { active } }); return n.count ? { ok: true as const } : fail("Recomendação inexistente."); }
/** Recomendações vigentes para o atendimento: cada campo da recomendação, se preenchido, precisa coincidir. */
export async function recommendationsFor(q: { kind: string; unitId?: string | null; professionalId?: string | null; specialtyId?: string | null; procedureCode?: string | null }) {
  const rs = await db.scheduleRecommendation.findMany({ where: { kind: q.kind, active: true }, orderBy: { id: "asc" } });
  return rs.filter((r) => (!r.unitId || r.unitId === q.unitId) && (!r.professionalId || r.professionalId === q.professionalId) && (!r.specialtyId || r.specialtyId === q.specialtyId) && (!r.procedureCode || r.procedureCode === q.procedureCode)).map((r) => ({ id: r.id, text: r.text, complement: r.complement, full: r.complement ? `${r.text} — ${r.complement}` : r.text }));
}
/** Orientações impressas no comprovante: recomendações cadastradas e orientações do procedimento (preparo/endereço alternativo) ou da especialidade. */
export async function orientations(appointmentId: string) {
  const ap = await db.appointment.findUnique({ where: { id: appointmentId }, include: { agenda: true } }); if (!ap) return [];
  const pr = ap.procedureCode ? await db.procedure.findUnique({ where: { code: ap.procedureCode } }) : null; const exam = pr && (pr.kind === "EXAME" || pr.kind === "PROCEDIMENTO"); const sp = ap.specialtyId ? await db.specialty.findUnique({ where: { id: ap.specialtyId } }) : null;
  const out: { source: string; text: string }[] = [];
  for (const r of await recommendationsFor({ kind: exam ? pr!.kind : "CONSULTA", unitId: ap.unitId, professionalId: ap.agenda?.professionalId, specialtyId: ap.specialtyId, procedureCode: ap.procedureCode })) out.push({ source: "Recomendação", text: r.full });
  if (pr?.guidance) out.push({ source: "Procedimento", text: pr.guidance }); if (sp?.guidance && !exam) out.push({ source: "Consulta", text: sp.guidance });
  return out;
}

/* ------------------------------ motivos de atendimento e regras por horário ------------------------------ */
export async function addReason(name: string) {
  if (!name.trim()) return fail("Informe o nome do motivo de atendimento."); if (await db.visitReason.findUnique({ where: { name: name.trim() } })) return fail("Já existe um motivo com este nome.");
  return { ok: true as const, reason: await db.visitReason.create({ data: { name: name.trim() } }) };
}
export async function setReasonActive(id: string, active: boolean) { const n = await db.visitReason.updateMany({ where: { id }, data: { active } }); return n.count ? { ok: true as const } : fail("Motivo inexistente."); }

export type SlotRuleInput = { agendaId: string; time?: string; turn?: string; reasonId?: string; procedureCodes?: string[]; procedureGroupId?: string; access?: string; roles?: string[]; originUnits?: string[]; regions?: string[] };
export async function setSlotRule(o: SlotRuleInput) {
  const a = await db.agenda.findUnique({ where: { id: o.agendaId } }); if (!a) return fail("Agenda inexistente.");
  if (o.time && o.turn) return fail("Informe o horário ou o turno, não os dois.");
  if (o.time) { const { slotTimes } = await import("./scheduling"); if (!slotTimes(a.startTime, a.slots, a.intervalMin).includes(o.time)) return fail(`O horário ${o.time} não existe nesta agenda.`); }
  if (o.turn && !(TURNS as readonly string[]).includes(o.turn)) return fail("Turno inválido (MANHA, TARDE ou NOITE).");
  const access = o.access || "AMBOS"; if (!(ACCESS as readonly string[]).includes(access)) return fail("Tipo de acesso inválido (INTERNO, EXTERNO ou AMBOS).");
  if (o.reasonId) { const r = await db.visitReason.findUnique({ where: { id: o.reasonId } }); if (!r || !r.active) return fail("Motivo de atendimento inexistente ou inativo."); }
  for (const c of o.procedureCodes ?? []) if (!(await db.procedure.findUnique({ where: { code: c } }))) return fail(`Procedimento/exame inexistente: ${c}.`);
  if (o.procedureGroupId && !(await db.procedureGroup.findUnique({ where: { id: o.procedureGroupId } }))) return fail("Grupo de procedimentos inexistente.");
  for (const u of o.originUnits ?? []) if (!(await db.unit.findUnique({ where: { id: u } }))) return fail("Unidade de origem inexistente.");
  const same = await db.slotRule.findFirst({ where: { agendaId: a.id, time: o.time ?? null, turn: o.turn ?? null } }); const data = { agendaId: a.id, time: o.time ?? null, turn: o.turn ?? null, reasonId: o.reasonId ?? null, procedureCodes: o.procedureCodes?.length ? o.procedureCodes.join(",") : null, procedureGroupId: o.procedureGroupId ?? null, access, roles: o.roles?.length ? o.roles.join(",") : null, originUnits: o.originUnits?.length ? o.originUnits.join(",") : null, regions: o.regions?.length ? o.regions.join(",") : null };
  return { ok: true as const, rule: same ? await db.slotRule.update({ where: { id: same.id }, data }) : await db.slotRule.create({ data }) };
}
export async function removeSlotRule(id: string) { const n = await db.slotRule.deleteMany({ where: { id } }); return n.count ? { ok: true as const } : fail("Regra inexistente."); }
export const listSlotRules = (agendaId: string) => db.slotRule.findMany({ where: { agendaId }, orderBy: [{ time: "asc" }, { turn: "asc" }] });
const applies = (r: { time: string | null; turn: string | null }, time: string) => (!r.time && !r.turn) || r.time === time || (!!r.turn && r.turn === turnOf(time));
async function allowedCodes(r: { procedureCodes: string | null; procedureGroupId: string | null }) {
  if (!r.procedureCodes && !r.procedureGroupId) return null; const set = new Set(csv(r.procedureCodes));
  if (r.procedureGroupId) { const g = await db.procedureGroup.findUnique({ where: { id: r.procedureGroupId } }); if (g) { for (const c of csv(g.codes)) set.add(c); if (g.prefix) for (const p of await db.procedure.findMany({ where: { code: { startsWith: g.prefix } }, select: { code: true } })) set.add(p.code); } }
  return set;
}
/** Acesso do horário (INTERNO/EXTERNO/AMBOS) conforme as regras que valem para ele. */
export async function slotAccess(agendaId: string, time: string) {
  const rs = (await db.slotRule.findMany({ where: { agendaId } })).filter((r) => applies(r, time) && r.access !== "AMBOS"); return rs.length ? (rs[0].access as "INTERNO" | "EXTERNO") : "AMBOS";
}
export async function checkSlotRules(inp: RegInput, a: { id: string; unitId: string }) {
  const blocks: string[] = [];
  for (const r of (await db.slotRule.findMany({ where: { agendaId: a.id } })).filter((x) => applies(x, inp.time))) {
    const allowed = await allowedCodes(r);
    if (allowed) { if (!inp.procedureCode) blocks.push("Este horário só admite procedimentos/exames específicos: informe o procedimento."); else if (!allowed.has(inp.procedureCode)) blocks.push(`Procedimento/exame não permitido para o horário ${inp.time} desta agenda.`); }
    if (r.roles && (!inp.role || !csv(r.roles).includes(inp.role))) blocks.push("Horário restrito a um grupo de perfis de usuários do sistema.");
    if (inp.originUnitId) {
      if (r.access === "INTERNO" && inp.originUnitId !== a.unitId) blocks.push("Horário restrito à unidade de saúde de acesso (uso interno).");
      if (r.access === "EXTERNO" && inp.originUnitId === a.unitId) blocks.push("Horário restrito a unidades externas.");
      if (r.originUnits && !csv(r.originUnits).includes(inp.originUnitId)) blocks.push("A unidade de origem não tem acesso a este horário.");
      if (r.regions) { const u = await db.unit.findUnique({ where: { id: inp.originUnitId } }); if (!u?.region || !csv(r.regions).includes(u.region)) blocks.push("A regional de saúde da unidade de origem não tem acesso a este horário."); }
    } else if (r.originUnits || r.regions) blocks.push("Informe a unidade de origem: o horário é restrito por unidade ou regional de saúde.");
    if (r.reasonId) { const rs = await db.visitReason.findUnique({ where: { id: r.reasonId } }); if (!inp.reasonId) blocks.push(`Horário destinado ao motivo "${rs?.name}": informe o motivo de atendimento.`); else if (inp.reasonId !== r.reasonId) blocks.push(`Horário destinado ao motivo "${rs?.name}".`); }
  }
  return [...new Set(blocks)];
}
/** Agendas (e horários livres) configurados para um motivo de atendimento. */
export async function agendasByReason(reasonId: string, f: { from?: Date; specialtyId?: string; unitId?: string } = {}) {
  const rules = await db.slotRule.findMany({ where: { reasonId } }); const ids = [...new Set(rules.map((r) => r.agendaId))]; if (!ids.length) return [];
  const as = await db.agenda.findMany({ where: { id: { in: ids }, status: "ATIVA", date: { gte: dayStart(f.from ?? new Date()) }, ...(f.specialtyId ? { specialtyId: f.specialtyId } : {}), ...(f.unitId ? { unitId: f.unitId } : {}) }, include: { professional: true, specialty: true }, orderBy: [{ date: "asc" }, { startTime: "asc" }] });
  const out = []; for (const a of as) { const { times } = await ops.freeTimes(a.id); const mine = rules.filter((r) => r.agendaId === a.id); const ok = times.filter((t) => mine.some((r) => applies(r, t))); if (ok.length) out.push({ agendaId: a.id, date: ymd(a.date), professional: a.professional.name, specialty: a.specialty.name, times: ok }); }
  return out;
}

/* ------------------------------ grupos de usuários ------------------------------ */
export async function createUserGroup(name: string) { if (!name.trim()) return fail("Informe o nome do grupo."); if (await db.userGroup.findUnique({ where: { name: name.trim() } })) return fail("Já existe um grupo com este nome."); return { ok: true as const, group: await db.userGroup.create({ data: { name: name.trim() } }) }; }
export async function setUserGroupActive(id: string, active: boolean) { const n = await db.userGroup.updateMany({ where: { id }, data: { active } }); return n.count ? { ok: true as const } : fail("Grupo inexistente."); }
export async function addGroupMember(groupId: string, patientId: string) {
  const g = await db.userGroup.findUnique({ where: { id: groupId } }); if (!g) return fail("Grupo inexistente."); if (!g.active) return fail("Grupo inativo."); if (!(await db.patient.findUnique({ where: { id: patientId } }))) return fail("Paciente não encontrado.");
  if (await db.userGroupMember.findUnique({ where: { groupId_patientId: { groupId, patientId } } })) return fail("O paciente já integra o grupo."); await db.userGroupMember.create({ data: { groupId, patientId } }); return { ok: true as const };
}
export async function removeGroupMember(groupId: string, patientId: string) { const n = await db.userGroupMember.deleteMany({ where: { groupId, patientId } }); return n.count ? { ok: true as const } : fail("O paciente não integra o grupo."); }
export const listGroupMembers = async (groupId: string) => { const ms = await db.userGroupMember.findMany({ where: { groupId } }); const ps = await db.patient.findMany({ where: { id: { in: ms.map((m) => m.patientId) } }, orderBy: { name: "asc" } }); return ps.map((p) => ({ patientId: p.id, name: p.name })); };
/** Identificação do grupo de usuários vinculado ao agendamento (recepção, histórico e comprovante). */
export async function groupLabel(appointmentId: string) { const ap = await db.appointment.findUnique({ where: { id: appointmentId } }); if (!ap?.userGroupId) return null; const g = await db.userGroup.findUnique({ where: { id: ap.userGroupId } }); return g ? { id: g.id, name: g.name } : null; }
/** Agenda todos os integrantes do grupo na mesma agenda (única data); se algum falhar, desfaz os demais. */
export async function bookUserGroup(o: { groupId: string; agendaId: string; role?: string; by?: string; originUnitId?: string | null; procedureCode?: string | null }) {
  const g = await db.userGroup.findUnique({ where: { id: o.groupId } }); if (!g) return fail("Grupo inexistente."); if (!g.active) return fail("Grupo inativo.");
  const members = await listGroupMembers(g.id); if (!members.length) return fail("O grupo não tem integrantes.");
  const { times } = await ops.freeTimes(o.agendaId); if (times.length < members.length) return fail(`A agenda tem ${times.length} vaga(s) livre(s) para ${members.length} integrante(s).`);
  const done: string[] = [];
  for (let i = 0; i < members.length; i++) {
    const r = await core.bookAppointment({ agendaId: o.agendaId, time: times[i], patientId: members[i].patientId, role: o.role, by: o.by, originUnitId: o.originUnitId ?? null, procedureCode: o.procedureCode ?? null, userGroupId: g.id });
    if (!r.ok) { for (const id of done) await core.cancelAppointment(id, { reason: "Agendamento do grupo desfeito: um integrante não pôde ser agendado.", by: o.by, enforceDeadline: false, returnToWaitlist: false }); return fail(`${members[i].name}: ${r.errors.join(" ")}`); }
    done.push(r.appointment.id);
  }
  return { ok: true as const, appointmentIds: done };
}

/* ------------------------------ convênios ------------------------------ */
export async function createAgreement(name: string) { if (!name.trim()) return fail("Informe o nome do convênio."); if (await db.agreement.findUnique({ where: { name: name.trim() } })) return fail("Já existe um convênio com este nome."); return { ok: true as const, agreement: await db.agreement.create({ data: { name: name.trim() } }) }; }
export async function setAgreementActive(id: string, active: boolean) { const n = await db.agreement.updateMany({ where: { id }, data: { active } }); return n.count ? { ok: true as const } : fail("Convênio inexistente."); }
export async function linkAgreementProcedure(o: { agreementId: string; procedureCode: string; value: number; isDefault?: boolean }) {
  if (!(await db.agreement.findUnique({ where: { id: o.agreementId } }))) return fail("Convênio inexistente."); if (!(await db.procedure.findUnique({ where: { code: o.procedureCode } }))) return fail("Procedimento/exame inexistente.");
  if (!Number.isFinite(o.value) || o.value < 0) return fail("Valor inválido.");
  if (o.isDefault) await db.agreementProcedure.updateMany({ where: { procedureCode: o.procedureCode }, data: { isDefault: false } });
  const key = { agreementId_procedureCode: { agreementId: o.agreementId, procedureCode: o.procedureCode } }; const data = { value: o.value, isDefault: !!o.isDefault };
  await db.agreementProcedure.upsert({ where: key, update: data, create: { agreementId: o.agreementId, procedureCode: o.procedureCode, ...data } }); return { ok: true as const };
}
export async function setAgreementQuota(o: { agreementId: string; month: string; limitQty?: number; limitValue?: number }) {
  if (!(await db.agreement.findUnique({ where: { id: o.agreementId } }))) return fail("Convênio inexistente."); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.month)) return fail("Competência inválida (AAAA-MM).");
  const q = o.limitQty ?? 0, v = o.limitValue ?? 0; if (q < 0 || v < 0 || (q === 0 && v === 0)) return fail("Informe o limite de quantidade e/ou de valor.");
  await db.agreementQuota.upsert({ where: { agreementId_month: { agreementId: o.agreementId, month: o.month } }, update: { limitQty: q, limitValue: v }, create: { agreementId: o.agreementId, month: o.month, limitQty: q, limitValue: v } }); return { ok: true as const };
}
/** Convênios que atendem o procedimento, com o padrão em primeiro lugar (sugestão). */
export async function suggestAgreements(procedureCode: string) {
  const rows = await db.agreementProcedure.findMany({ where: { procedureCode, agreement: { active: true } }, include: { agreement: true } }); return rows.sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.agreement.name.localeCompare(b.agreement.name)).map((r) => ({ agreementId: r.agreementId, name: r.agreement.name, value: r.value, isDefault: r.isDefault }));
}
export async function resolveAgreement(procedureCode: string | null | undefined, agreementId: string | null | undefined, qty = 1) {
  if (!procedureCode) return { ok: true as const, agreement: null as null | { id: string; name: string }, unitValue: 0, total: 0 };
  const sug = await suggestAgreements(procedureCode);
  if (agreementId) { const ag = await db.agreement.findUnique({ where: { id: agreementId } }); if (!ag || !ag.active) return fail("Convênio inexistente ou inativo."); const r = sug.find((s) => s.agreementId === agreementId); if (!r) return fail(`O convênio ${ag.name} não atende o procedimento informado.`); return { ok: true as const, agreement: { id: ag.id, name: ag.name }, unitValue: r.value, total: Math.round(r.value * qty * 100) / 100 }; }
  const def = sug.find((s) => s.isDefault); return def ? { ok: true as const, agreement: { id: def.agreementId, name: def.name }, unitValue: def.value, total: Math.round(def.value * qty * 100) / 100 } : { ok: true as const, agreement: null, unitValue: 0, total: 0 };
}

/* ------------------------------ equipes multidisciplinares ------------------------------ */
export async function createTeam(name: string) { if (!name.trim()) return fail("Informe o nome da equipe."); if (await db.careTeam.findUnique({ where: { name: name.trim() } })) return fail("Já existe uma equipe com este nome."); return { ok: true as const, team: await db.careTeam.create({ data: { name: name.trim() } }) }; }
export async function setTeamActive(id: string, active: boolean) { const n = await db.careTeam.updateMany({ where: { id }, data: { active } }); return n.count ? { ok: true as const } : fail("Equipe inexistente."); }
export async function addTeamMember(o: { teamId: string; professionalId: string; specialtyId?: string; procedureCode?: string; agreementId?: string }) {
  if (!(await db.careTeam.findUnique({ where: { id: o.teamId } }))) return fail("Equipe inexistente."); const p = await db.professional.findUnique({ where: { id: o.professionalId } }); if (!p) return fail("Profissional inexistente.");
  if (await db.careTeamMember.findFirst({ where: { teamId: o.teamId, professionalId: o.professionalId } })) return fail("O profissional já integra a equipe.");
  const specialtyId = o.specialtyId ?? p.specialtyId ?? null; if (o.specialtyId && !(await db.specialty.findUnique({ where: { id: o.specialtyId } }))) return fail("Especialidade inexistente.");
  if (o.procedureCode && !(await db.procedure.findUnique({ where: { code: o.procedureCode } }))) return fail("Procedimento inexistente."); if (o.agreementId && !(await db.agreement.findUnique({ where: { id: o.agreementId } }))) return fail("Convênio inexistente.");
  return { ok: true as const, member: await db.careTeamMember.create({ data: { teamId: o.teamId, professionalId: o.professionalId, specialtyId, procedureCode: o.procedureCode ?? null, agreementId: o.agreementId ?? null } }) };
}
export async function removeTeamMember(id: string) { const n = await db.careTeamMember.deleteMany({ where: { id } }); return n.count ? { ok: true as const } : fail("Integrante inexistente."); }
/** Integrantes da equipe com especialidade, procedimento de consulta e convênio. */
export async function teamRoster(teamId: string) {
  const ms = await db.careTeamMember.findMany({ where: { teamId }, orderBy: { id: "asc" } }); const profs = new Map((await db.professional.findMany({ where: { id: { in: ms.map((m) => m.professionalId) } } })).map((p) => [p.id, p.name])); const specs = new Map((await db.specialty.findMany()).map((s) => [s.id, s.name])); const procs = new Map((await db.procedure.findMany({ where: { code: { in: ms.map((m) => m.procedureCode ?? "") } } })).map((p) => [p.code, p.name])); const ags = new Map((await db.agreement.findMany()).map((a) => [a.id, a.name]));
  return ms.map((m) => ({ memberId: m.id, professionalId: m.professionalId, professional: profs.get(m.professionalId) ?? "—", specialtyId: m.specialtyId, specialty: m.specialtyId ? specs.get(m.specialtyId) ?? "—" : "—", procedureCode: m.procedureCode, procedure: m.procedureCode ? procs.get(m.procedureCode) ?? m.procedureCode : "—", agreement: m.agreementId ? ags.get(m.agreementId) ?? "—" : "—" }));
}
/** Agendas futuras dos profissionais da equipe. */
export async function teamAgendas(teamId: string, from = new Date()) {
  const ids = (await db.careTeamMember.findMany({ where: { teamId } })).map((m) => m.professionalId); if (!ids.length) return [];
  const as = await db.agenda.findMany({ where: { professionalId: { in: ids }, status: "ATIVA", date: { gte: dayStart(from) } }, include: { professional: true, specialty: true, appointments: true }, orderBy: [{ date: "asc" }, { startTime: "asc" }] });
  return as.map((a) => ({ agendaId: a.id, date: ymd(a.date), professional: a.professional.name, specialty: a.specialty.name, free: Math.max(0, a.slots - a.reserved - a.appointments.filter((x) => x.status !== "CANCELADO").length) }));
}
/** Agenda o paciente com todos os membros da equipe (primeira vaga de cada um a partir da data); tudo ou nada. */
export async function bookTeam(o: { teamId: string; patientId: string; from?: Date; role?: string; by?: string; originUnitId?: string | null }) {
  const t = await db.careTeam.findUnique({ where: { id: o.teamId } }); if (!t) return fail("Equipe inexistente."); if (!t.active) return fail("Equipe inativa.");
  const roster = await db.careTeamMember.findMany({ where: { teamId: t.id } }); if (!roster.length) return fail("A equipe não tem integrantes.");
  const done: string[] = [];
  for (const m of roster) {
    let ok = false; const as = await ops.compatibleAgendas({ professionalId: m.professionalId, specialtyId: m.specialtyId ?? undefined, from: o.from });
    for (const a of as) { const { times } = await ops.freeTimes(a.id); for (const time of times) { const r = await core.bookAppointment({ agendaId: a.id, time, patientId: o.patientId, role: o.role, by: o.by, originUnitId: o.originUnitId ?? null, procedureCode: m.procedureCode, agreementId: m.agreementId, teamId: t.id }); if (r.ok) { done.push(r.appointment.id); ok = true; } break; } if (ok) break; }
    if (!ok) { for (const id of done) await core.cancelAppointment(id, { reason: "Agendamento da equipe desfeito: sem vaga para um dos integrantes.", by: o.by, enforceDeadline: false, returnToWaitlist: false }); const pn = (await db.professional.findUnique({ where: { id: m.professionalId } }))?.name; return fail(`Sem vaga disponível para ${pn ?? "um integrante"}; nenhum agendamento foi feito.`); }
  }
  return { ok: true as const, appointmentIds: done };
}

/* ------------------------------ estratificação de risco ------------------------------ */
export async function setRiskConfig(o: { unitId?: string; professionalId?: string; enabled: boolean }) {
  if (!o.unitId && !o.professionalId) return fail("Informe a unidade ou o profissional."); if (o.unitId && !(await db.unit.findUnique({ where: { id: o.unitId } }))) return fail("Unidade inexistente."); if (o.professionalId && !(await db.professional.findUnique({ where: { id: o.professionalId } }))) return fail("Profissional inexistente.");
  if (o.unitId) await setSetting(`agenda.risk.unit.${o.unitId}`, o.enabled ? "1" : "0"); if (o.professionalId) await setSetting(`agenda.risk.prof.${o.professionalId}`, o.enabled ? "1" : "0"); return { ok: true as const };
}

/* ------------------------------ requerente ------------------------------ */
export async function addRequester(o: { name: string; cpf?: string; cns?: string; birthDate?: Date; sex?: string; contact?: string; council?: string; specialtyId?: string; unitId?: string }) {
  if (!o.name.trim()) return fail("Informe o nome do requerente.");
  const full = (await getSettingNum("agenda.requesterFull", 0)) === 1; const cpf = onlyDigits(o.cpf), cns = onlyDigits(o.cns);
  if (full) { if (o.name.trim().split(/\s+/).length < 2) return fail("Informe o nome completo."); if (!cpf) return fail("Informe o CPF."); if (!cns) return fail("Informe o CNS."); if (!o.birthDate) return fail("Informe a data de nascimento."); if (!o.sex) return fail("Informe o gênero."); if (onlyDigits(o.contact).length < 8) return fail("Informe um contato válido (telefone ou celular)."); }
  if (cpf && !validCPF(cpf)) return fail("CPF inválido."); if (cns && !validCns(cns)) return fail("CNS inválido."); if (o.birthDate && (Number.isNaN(o.birthDate.getTime()) || o.birthDate.getTime() > Date.now())) return fail("Data de nascimento inválida.");
  if (o.sex && !["M", "F", "O"].includes(o.sex)) return fail("Gênero inválido (M, F ou O)."); if (cpf && (await db.requester.findFirst({ where: { cpf } }))) return fail("Já existe um requerente com este CPF.");
  return { ok: true as const, requester: await db.requester.create({ data: { name: o.name.trim(), cpf: cpf || null, cns: cns || null, birthDate: o.birthDate ?? null, sex: o.sex ?? null, contact: o.contact?.trim() || null, council: o.council?.trim() || null, specialtyId: o.specialtyId ?? null, unitId: o.unitId ?? null } }) };
}

/* ------------------------------ validação complementar do agendamento ------------------------------ */
export async function checkRules(inp: RegInput, a: AgendaLike) {
  const blocks: string[] = [...(await checkSlotRules(inp, a))], warns: string[] = [];
  if (inp.transfer) return { blocks, warns };
  const pr = inp.procedureCode ? await db.procedure.findUnique({ where: { code: inp.procedureCode } }) : null; const isExam = !!pr && (pr.kind === "EXAME" || pr.kind === "PROCEDIMENTO");
  // motivo de atendimento
  if (inp.reasonId) { const r = await db.visitReason.findUnique({ where: { id: inp.reasonId } }); if (!r || !r.active) blocks.push("Motivo de atendimento inexistente ou inativo."); }
  // local de atendimento e-SUS
  if (inp.esusLocal && !(await (await import("./agendaExt")).esusLocais()).includes(inp.esusLocal)) blocks.push("Local de atendimento e-SUS inválido ou desativado.");
  // anexos obrigatórios conforme CBO-S e procedimento
  { const ext = await import("./agendaExt"); const sp = await db.specialty.findUnique({ where: { id: a.specialtyId } }); const miss = await ext.missingDocs(inp.patientId, { cbo: sp?.cbo, procedureCode: inp.procedureCode }); if (miss.length) blocks.push(`Anexo(s) obrigatório(s) ausente(s) para o usuário: ${miss.join(", ")}.`); }
  // estratificação de risco por unidade e profissional
  const need = (await getSettingNum(`agenda.risk.unit.${a.unitId}`, 0)) === 1 || (await getSettingNum(`agenda.risk.prof.${a.professionalId}`, 0)) === 1;
  if (inp.riskLevel && !(RISKS as readonly string[]).includes(inp.riskLevel)) blocks.push("Estratificação de risco inválida (NENHUM, HABITUAL, INTERMEDIARIO ou ALTO).");
  else if (need && !inp.riskLevel) blocks.push(isExam ? "A unidade de atendimento exige a estratificação de risco para procedimentos e exames." : "A estratificação de risco é exigida neste atendimento (configuração da unidade/profissional).");
  // unidade de origem de acesso (centrais agendam por qualquer origem)
  if ((await getSetting("agenda.originPolicy", "QUALQUER")) === "PROPRIA" && inp.accessUnitId && inp.originUnitId !== inp.accessUnitId && !csv(await getSetting("agenda.centralUnits", "")).includes(inp.accessUnitId)) blocks.push("Agendamento permitido somente pela própria unidade de saúde de origem de acesso (parametrização).");
  // limite de autorizações de procedimentos e exames por usuário no período
  const lim = await getSettingNum("agenda.authLimit", 0);
  if (lim > 0 && isExam) { const days = await getSettingNum("agenda.authLimitDays", 30); const since = new Date(Date.now() - days * 86_400_000); const mine = await db.appointment.findMany({ where: { patientId: inp.patientId, status: { in: ACTIVE }, createdAt: { gte: since }, procedureCode: { not: null } }, select: { procedureCode: true } }); const kinds = new Map((await db.procedure.findMany({ where: { code: { in: mine.map((m) => m.procedureCode!) } }, select: { code: true, kind: true } })).map((p) => [p.code, p.kind])); const n = mine.filter((m) => ["EXAME", "PROCEDIMENTO"].includes(kinds.get(m.procedureCode!) ?? "")).length; if (n >= lim) blocks.push(`Limite de ${lim} autorização(ões) de procedimentos/exames atingido nos últimos ${days} dia(s) (${n} no período).`); }
  // quantidade do procedimento/exame
  const qty = inp.qty ?? 1;
  if (qty !== 1) { if (!Number.isInteger(qty) || qty < 1) blocks.push("Quantidade inválida."); else if (!isExam) blocks.push("A quantidade só pode ser alterada em procedimentos e exames."); else if ((await getSettingNum("agenda.allowQty", 0)) !== 1) blocks.push("A alteração da quantidade do procedimento/exame não está habilitada (parâmetro)."); else if (qty > (pr!.qtyMax ?? 99)) blocks.push(`Quantidade acima do máximo permitido (${pr!.qtyMax ?? 99}).`); }
  // convênio, valor e cota
  const rs = await resolveAgreement(inp.procedureCode, inp.agreementId, qty);
  if (!rs.ok) blocks.push(rs.error);
  else {
    if (!rs.agreement && isExam && (await getSettingNum("agenda.agreementRequired", 0)) === 1) blocks.push("Informe o convênio do procedimento/exame (exigência parametrizada).");
    if (rs.agreement) { const q = await db.agreementQuota.findUnique({ where: { agreementId_month: { agreementId: rs.agreement.id, month: ymd(a.date).slice(0, 7) } } }); if (q) { if (q.limitQty > 0 && q.usedQty + qty > q.limitQty) blocks.push(`Cota do convênio ${rs.agreement.name} esgotada em quantidade (${q.usedQty}/${q.limitQty}).`); if (q.limitValue > 0 && q.usedValue + rs.total > q.limitValue + 1e-9) blocks.push(`Cota do convênio ${rs.agreement.name} esgotada em valor (limite ${q.limitValue.toFixed(2)}).`); } }
  }
  // limite mensal em valor do procedimento/exame
  if (inp.procedureCode && rs.ok) { const lim = await (await import("./agendaExt")).limitFor(inp.procedureCode, ymd(a.date).slice(0, 7)); if (lim) { const add = rs.agreement ? rs.total : (pr?.value ?? 0) * qty; if (lim.usedValue + add > lim.limitValue + 1e-9) blocks.push(`Limite mensal em valor do procedimento/exame esgotado (R$ ${lim.usedValue.toFixed(2)} de R$ ${lim.limitValue.toFixed(2)}).`); } }
  // grupo de usuários: integrante, perfil habilitado e única data por especialidade
  if (inp.userGroupId) {
    const g = await db.userGroup.findUnique({ where: { id: inp.userGroupId } }); const roles = csv(await getSetting("agenda.groupRoles", ""));
    if (!g || !g.active) blocks.push("Grupo de usuários inexistente ou inativo."); else {
      if (roles.length && (!inp.role || !roles.includes(inp.role))) blocks.push("Perfil sem permissão para agendar por grupo de usuários.");
      if (!(await db.userGroupMember.findUnique({ where: { groupId_patientId: { groupId: g.id, patientId: inp.patientId } } }))) blocks.push(`O paciente não integra o grupo ${g.name}.`);
      const other = await db.appointment.findFirst({ where: { userGroupId: g.id, specialtyId: a.specialtyId, status: { in: ACTIVE }, NOT: { date: a.date } } }); if (other) blocks.push(`O grupo ${g.name} já está agendado em outra data (${ymd(other.date)}): todos os usuários do grupo ficam em uma única data.`);
    }
  }
  // equipe multidisciplinar
  if (inp.teamId) { const t = await db.careTeam.findUnique({ where: { id: inp.teamId } }); if (!t || !t.active) blocks.push("Equipe inexistente ou inativa."); else { const m = await db.careTeamMember.findFirst({ where: { teamId: t.id, professionalId: a.professionalId } }); if (!m) blocks.push(`O profissional da agenda não integra a equipe ${t.name}.`); else if (m.specialtyId && m.specialtyId !== a.specialtyId) blocks.push("A especialidade da agenda difere da especialidade do integrante na equipe."); } }
  // requerente
  if (inp.requesterId && !(await db.requester.findUnique({ where: { id: inp.requesterId } }))) blocks.push("Profissional requerente inexistente.");
  else if (!inp.requesterId && isExam && (await getSettingNum("agenda.requesterRequired", 0)) === 1) blocks.push("Informe o profissional requerente do procedimento/exame (exigência parametrizada).");
  return { blocks: [...new Set(blocks)], warns };
}

/** Campos adicionais gravados com o agendamento e a baixa na cota do convênio. */
export async function bookingExtras(inp: RegInput, a: AgendaLike) {
  const qty = inp.qty ?? 1; const rs = await resolveAgreement(inp.procedureCode, inp.agreementId, qty); const ag = rs.ok ? rs.agreement : null; const total = rs.ok ? rs.total : 0; const pr = inp.procedureCode ? await db.procedure.findUnique({ where: { code: inp.procedureCode } }) : null;
  return { data: { userGroupId: inp.userGroupId ?? null, agreementId: ag?.id ?? null, agreementValue: ag ? total : null, teamId: inp.teamId ?? null, riskLevel: inp.riskLevel ?? null, qty, auto: !!inp.auto, requesterId: inp.requesterId ?? null, reasonId: inp.reasonId ?? null, esusLocal: inp.esusLocal ?? null, chargeValue: ag ? total : (pr?.value ?? 0) * qty, kind: pr && (pr.kind === "EXAME" || pr.kind === "PROCEDIMENTO") ? pr.kind : "CONSULTA" }, quota: ag ? { agreementId: ag.id, month: ymd(a.date).slice(0, 7), qty, value: total } : null };
}
export async function consumeAgreementQuota(q: { agreementId: string; month: string; qty: number; value: number } | null) { if (q) await db.agreementQuota.updateMany({ where: { agreementId: q.agreementId, month: q.month }, data: { usedQty: { increment: q.qty }, usedValue: { increment: q.value } } }); }
/** Devolve a cota do convênio quando o agendamento é cancelado. */
export async function releaseAgreementQuota(ap: { agreementId: string | null; agreementValue: number | null; qty: number; date: Date }) {
  if (!ap.agreementId) return; const month = ymd(ap.date).slice(0, 7); const q = await db.agreementQuota.findUnique({ where: { agreementId_month: { agreementId: ap.agreementId, month } } }); if (!q) return;
  await db.agreementQuota.update({ where: { id: q.id }, data: { usedQty: Math.max(0, q.usedQty - ap.qty), usedValue: Math.max(0, Math.round((q.usedValue - (ap.agreementValue ?? 0)) * 100) / 100) } });
}

/* ------------------------------ transferência automática ------------------------------ */
export type TransferTarget = { agendaId: string; date: string; time: string; professional: string };
export type TransferItem = { appointmentId: string; patient: string; fromDate: string; fromTime: string; to: TransferTarget | null; reason?: string };
/** Plano: verifica as vagas das novas datas antes de mover (nada é alterado aqui). */
export async function planTransfer(o: { appointmentIds: string[]; fromDate: Date }) {
  const taken = new Set<string>(); const items: TransferItem[] = [];
  for (const id of o.appointmentIds) {
    const ap = await db.appointment.findUnique({ where: { id }, include: { patient: true, agenda: true } }); if (!ap) { items.push({ appointmentId: id, patient: "—", fromDate: "", fromTime: "", to: null, reason: "Agendamento inexistente." }); continue; }
    const base = { appointmentId: id, patient: ap.patient.name, fromDate: ymd(ap.date), fromTime: ap.time };
    if (!["AGENDADO", "CONFIRMADO"].includes(ap.status)) { items.push({ ...base, to: null, reason: `Agendamento ${ap.status.toLowerCase()}: não pode ser transferido.` }); continue; }
    const as = (await ops.compatibleAgendas({ specialtyId: ap.specialtyId ?? undefined, unitId: ap.unitId ?? undefined, from: o.fromDate })).filter((x) => x.id !== ap.agendaId).sort((x, y) => Number(x.professionalId !== ap.agenda?.professionalId) - Number(y.professionalId !== ap.agenda?.professionalId) || x.date.getTime() - y.date.getTime());
    let to: TransferTarget | null = null;
    outer: for (const a of as) { const { times } = await ops.freeTimes(a.id); for (const t of times) { if (taken.has(`${a.id}|${t}`)) continue; const v = await core.validateBooking({ agendaId: a.id, time: t, patientId: ap.patientId, role: "ADMIN", procedureCode: ap.procedureCode, originUnitId: ap.originUnitId, reasonId: ap.reasonId, transfer: true }); if (v.blocks.length) continue; taken.add(`${a.id}|${t}`); to = { agendaId: a.id, date: ymd(a.date), time: t, professional: a.professional.name }; break outer; } }
    items.push({ ...base, to, reason: to ? undefined : "Sem vaga disponível nas datas informadas." });
  }
  return items;
}
/** Executa o plano; o operador pode trocar data/horário de um item (ajuste manual). */
export async function applyTransferPlan(plan: TransferItem[], o: { overrides?: Record<string, { agendaId: string; time: string }>; by?: string } = {}) {
  const moved: string[] = [], failed: { appointmentId: string; error: string }[] = [];
  for (const it of plan) { const t = o.overrides?.[it.appointmentId] ?? it.to; if (!t) { failed.push({ appointmentId: it.appointmentId, error: it.reason ?? "Sem destino." }); continue; } const r = await core.transferAppointment(it.appointmentId, t.agendaId, t.time, o.by, "ADMIN"); if (r.ok) { moved.push(it.appointmentId); await core.ev(it.appointmentId, "TRANSFERENCIA_AUTOMATICA", `Transferência a partir de ${ymd(new Date())} (${o.overrides?.[it.appointmentId] ? "ajuste manual" : "automática"})`, o.by); } else failed.push({ appointmentId: it.appointmentId, error: r.errors.join(" ") }); }
  return { moved, failed };
}
/** Busca de agendamentos para transferência: especialidade, profissional, horário, usuário, equipe e período. */
export async function searchForTransfer(f: { specialtyId?: string; professionalId?: string; time?: string; patient?: string; teamId?: string; from?: Date; to?: Date }) {
  let profIds: string[] | undefined; if (f.teamId) profIds = (await db.careTeamMember.findMany({ where: { teamId: f.teamId } })).map((m) => m.professionalId);
  const aps = await db.appointment.findMany({ where: { status: { in: ["AGENDADO", "CONFIRMADO"] }, ...(f.specialtyId ? { specialtyId: f.specialtyId } : {}), ...(f.time ? { time: f.time } : {}), ...(f.from || f.to ? { date: { ...(f.from ? { gte: dayStart(f.from) } : {}), ...(f.to ? { lt: addDays(dayStart(f.to), 1) } : {}) } } : {}), ...(f.patient ? { patient: { name: { contains: f.patient.trim() } } } : {}), ...(f.professionalId || profIds ? { agenda: { professionalId: f.professionalId ?? { in: profIds! } } } : {}) }, include: { patient: true, agenda: { include: { professional: true, specialty: true } } }, orderBy: [{ date: "asc" }, { time: "asc" }] });
  return aps.map((a) => ({ appointmentId: a.id, patient: a.patient.name, date: ymd(a.date), time: a.time, professional: a.agenda?.professional.name ?? "—", specialty: a.agenda?.specialty.name ?? "—", status: a.status }));
}
/** Outras agendas do mesmo dia (mesma especialidade) para alterar o horário do agendamento. */
export async function sameDayAlternatives(appointmentId: string) {
  const ap = await db.appointment.findUnique({ where: { id: appointmentId } }); if (!ap) return []; const as = await db.agenda.findMany({ where: { date: { gte: dayStart(ap.date), lt: addDays(dayStart(ap.date), 1) }, specialtyId: ap.specialtyId ?? undefined, status: "ATIVA", NOT: { id: ap.agendaId ?? "" } }, include: { professional: true } });
  const out = []; for (const a of as) { const { times } = await ops.freeTimes(a.id); if (times.length) out.push({ agendaId: a.id, professional: a.professional.name, times }); } return out;
}

/* ------------------------------ agendamento automático ------------------------------ */
export async function addAutoRule(o: { label: string; kind?: string; specialtyId?: string; procedureCode?: string; access?: string; minDays?: number; maxDays?: number | null; dailyLimit?: number | null }) {
  if (!o.label.trim()) return fail("Informe a identificação da regra."); if (o.kind && !["CONSULTA", "EXAME", "PROCEDIMENTO"].includes(o.kind)) return fail("Tipo inválido.");
  if (!o.kind && !o.specialtyId && !o.procedureCode) return fail("Informe o tipo, a especialidade ou o procedimento/exame (individual ou em grupo).");
  if (o.specialtyId && !(await db.specialty.findUnique({ where: { id: o.specialtyId } }))) return fail("Especialidade inexistente."); if (o.procedureCode && !(await db.procedure.findUnique({ where: { code: o.procedureCode } }))) return fail("Procedimento/exame inexistente.");
  const access = o.access || "AMBOS"; if (!(ACCESS as readonly string[]).includes(access)) return fail("Tipo de horário inválido (INTERNO, EXTERNO ou AMBOS)."); const min = o.minDays ?? 0; if (!Number.isInteger(min) || min < 0) return fail("Início inválido (dias ≥ 0).");
  if (o.maxDays != null && (!Number.isInteger(o.maxDays) || o.maxDays < min)) return fail("O encerramento da agenda não pode ser anterior ao início."); if (o.dailyLimit != null && (!Number.isInteger(o.dailyLimit) || o.dailyLimit < 1)) return fail("O limite diário deve ser de ao menos 1.");
  return { ok: true as const, rule: await db.autoSchedRule.create({ data: { label: o.label.trim(), kind: o.kind ?? null, specialtyId: o.specialtyId ?? null, procedureCode: o.procedureCode ?? null, access, minDays: min, maxDays: o.maxDays ?? null, dailyLimit: o.dailyLimit ?? null } }) };
}
export async function setAutoRuleActive(id: string, active: boolean) { const n = await db.autoSchedRule.updateMany({ where: { id }, data: { active } }); return n.count ? { ok: true as const } : fail("Regra inexistente."); }
/** Processo automático: agenda as solicitações abertas conforme as regras, respeitando horário inicial, tipo de horário, janela da agenda e limite diário. */
export async function runAutoSchedule(o: { now?: Date; by?: string; role?: string; force?: boolean } = {}) {
  const now = o.now ?? new Date(); const startHour = await getSettingNum("agenda.auto.startHour", 0);
  if (!o.force && now.getHours() < startHour) return { ok: false as const, error: `O processo automático só executa a partir das ${String(startHour).padStart(2, "0")}:00.` };
  const rules = await db.autoSchedRule.findMany({ where: { active: true }, orderBy: { id: "asc" } }); const reqs = await db.schedRequest.findMany({ where: { status: "ABERTA" }, orderBy: { createdAt: "asc" } });
  const scheduled: { requestId: string; appointmentId: string; ruleId: string }[] = [], skipped: { requestId: string; reason: string }[] = []; const usedToday = new Map<string, number>();
  for (const rule of rules) usedToday.set(rule.id, await db.appointmentEvent.count({ where: { kind: "AGENDAMENTO_AUTOMATICO", detail: { contains: `regra ${rule.id}` }, at: { gte: dayStart(now) } } }));
  for (const r of reqs) {
    const rule = rules.find((x) => (x.procedureCode ? x.procedureCode === r.procedureCode : x.specialtyId ? x.specialtyId === r.specialtyId : x.kind === r.kind)); if (!rule) { skipped.push({ requestId: r.id, reason: "Nenhuma regra de agendamento automático para a solicitação." }); continue; }
    if (rule.dailyLimit != null && (usedToday.get(rule.id) ?? 0) >= rule.dailyLimit) { skipped.push({ requestId: r.id, reason: `Limite diário de ${rule.dailyLimit} agendamento(s) automático(s) atingido.` }); continue; }
    const from = addDays(dayStart(now), rule.minDays), to = rule.maxDays != null ? addDays(dayStart(now), rule.maxDays) : null; let as = (await ops.compatibleAgendas({ specialtyId: r.specialtyId ?? undefined, from })).filter((a) => !to || a.date.getTime() < addDays(to, 1).getTime());
    if (!r.specialtyId) { const ok = new Set<string>(); for (const sr of await db.slotRule.findMany({ where: { OR: [{ procedureCodes: { not: null } }, { procedureGroupId: { not: null } }] } })) { const al = await allowedCodes(sr); if (al && r.procedureCode && al.has(r.procedureCode)) ok.add(sr.agendaId); } as = as.filter((a) => ok.has(a.id)); }
    let done = false;
    for (const a of as) { const { times } = await ops.freeTimes(a.id); for (const t of times) { if (rule.access !== "AMBOS") { const acc = await slotAccess(a.id, t); if (acc !== "AMBOS" && acc !== rule.access) continue; } const b = await core.bookAppointment({ agendaId: a.id, time: t, patientId: r.patientId, role: o.role ?? "ADMIN", by: o.by ?? "Agendamento automático", originUnitId: r.originUnitId, procedureCode: r.procedureCode, auto: true }); if (!b.ok) continue; await db.schedRequest.update({ where: { id: r.id }, data: { status: "AGENDADA", appointmentId: b.appointment.id } }); await core.ev(b.appointment.id, "AGENDAMENTO_AUTOMATICO", `Gerado pelo agendamento automático (regra ${rule.id}: ${rule.label})`, o.by); usedToday.set(rule.id, (usedToday.get(rule.id) ?? 0) + 1); scheduled.push({ requestId: r.id, appointmentId: b.appointment.id, ruleId: rule.id }); done = true; break; } if (done) break; }
    if (!done) skipped.push({ requestId: r.id, reason: "Sem vaga disponível na janela e no tipo de horário da regra." });
  }
  return { ok: true as const, scheduled, skipped };
}

/* ------------------------------ relatório de bloqueios ------------------------------ */
/** Totais de bloqueios por profissional, exame (horários/agenda), motivo e unidade de atendimento. */
export async function blocksSummary(f: { from?: Date; to?: Date } = {}) {
  const bs = await db.agendaBlock.findMany({ where: { ...(f.from ? { dateTo: { gte: dayStart(f.from) } } : {}), ...(f.to ? { dateFrom: { lt: addDays(dayStart(f.to), 1) } } : {}) } });
  const agendas = new Map((await db.agenda.findMany({ where: { id: { in: bs.map((b) => b.agendaId ?? "") } }, include: { professional: true } })).map((a) => [a.id, a])); const profs = new Map((await db.professional.findMany()).map((p) => [p.id, p.name])); const units = new Map((await db.unit.findMany()).map((u) => [u.id, u.name])); const procs = new Map((await db.procedure.findMany()).map((p) => [p.code, p.name]));
  const rules = await db.slotRule.findMany({ where: { agendaId: { in: [...agendas.keys()] } } });
  const tally = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1); const byProf = new Map<string, number>(), byUnit = new Map<string, number>(), byReason = new Map<string, number>(), byExam = new Map<string, number>();
  for (const b of bs) {
    const a = b.agendaId ? agendas.get(b.agendaId) : undefined; tally(byProf, b.professionalId ? profs.get(b.professionalId) ?? "—" : a ? a.professional.name : "—"); tally(byUnit, units.get(b.unitId ?? a?.unitId ?? "") ?? "—"); tally(byReason, b.reason);
    const codes = b.agendaId ? [...new Set(rules.filter((r) => r.agendaId === b.agendaId && r.procedureCodes).flatMap((r) => csv(r.procedureCodes)))] : []; if (codes.length) for (const c of codes) tally(byExam, procs.get(c) ?? c); else tally(byExam, "— (consulta/sem exame definido)");
  }
  const arr = (m: Map<string, number>) => [...m].map(([key, n]) => ({ key, n })).sort((x, y) => y.n - x.n || x.key.localeCompare(y.key));
  return { total: bs.length, byProfessional: arr(byProf), byExam: arr(byExam), byReason: arr(byReason), byUnit: arr(byUnit) };
}

/* ------------------------------ comprovante parametrizável ------------------------------ */
export const VOUCHER_FIELDS = ["cns", "sala", "obs", "orientacoes", "grupo", "convenio"] as const;
/** Campos opcionais do comprovante habilitados pelo gestor (todos, enquanto não houver parametrização). */
export async function voucherFields() { const v = await getSetting("agenda.voucher.fields", "*"); return v === "*" ? [...VOUCHER_FIELDS] : csv(v).filter((x) => (VOUCHER_FIELDS as readonly string[]).includes(x)); }
export async function setVoucherConfig(o: { fields: string[]; autoPrint: boolean }) {
  for (const f of o.fields) if (!(VOUCHER_FIELDS as readonly string[]).includes(f)) return fail(`Campo de comprovante desconhecido: ${f}.`);
  await setSetting("agenda.voucher.fields", o.fields.length ? o.fields.join(",") : "-"); await setSetting("agenda.voucher.autoPrint", o.autoPrint ? "1" : "0"); return { ok: true as const };
}
export async function voucherAutoPrint() { return (await getSettingNum("agenda.voucher.autoPrint", 0)) === 1; }

/** Orientações individualizadas (preparo, endereço alternativo) do procedimento/exame ou da especialidade, impressas no comprovante. */
export async function setGuidance(o: { procedureCode?: string; specialtyId?: string; text: string }) {
  if (!o.procedureCode && !o.specialtyId) return fail("Informe o procedimento/exame ou a especialidade.");
  if (o.procedureCode) { const n = await db.procedure.updateMany({ where: { code: o.procedureCode }, data: { guidance: o.text.trim() || null } }); if (!n.count) return fail("Procedimento/exame inexistente."); }
  if (o.specialtyId) { const n = await db.specialty.updateMany({ where: { id: o.specialtyId }, data: { guidance: o.text.trim() || null } }); if (!n.count) return fail("Especialidade inexistente."); }
  return { ok: true as const };
}
