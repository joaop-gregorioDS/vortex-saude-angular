import { db, getSetting, setSetting } from "./db";
import { onlyDigits } from "./format";
import { parseVitals } from "./clinical";

/**
 * Configurações gerais (onda 26): setores, expediente e plantões, restrição de horário do profissional por unidade, procedimentos da unidade,
 * campos adicionais, formulários/questionários, metas de saúde, priorização por idade, acesso às listas de espera por operador,
 * extratos de assistência e utilidades (identificação de usuário, busca de mensagens, notas do prontuário).
 */

type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const csv = (v?: string | null) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/* ------------------------------ setores da unidade ------------------------------ */
export async function addSector(unitId: string, name: string) {
  if (!(await db.unit.findUnique({ where: { id: unitId } }))) return fail("Unidade inexistente."); const n = name.trim(); if (!n) return fail("Informe o nome do setor.");
  if (await db.unitSector.findUnique({ where: { unitId_name: { unitId, name: n } } })) return fail("Setor já cadastrado na unidade."); return { ok: true as const, sector: await db.unitSector.create({ data: { unitId, name: n } }) };
}
export async function setSectorActive(id: string, active: boolean) { const s = await db.unitSector.findUnique({ where: { id } }); if (!s) return fail("Setor inexistente."); await db.unitSector.update({ where: { id }, data: { active } }); return { ok: true as const }; }
export const listSectors = (unitId: string, onlyActive = true) => db.unitSector.findMany({ where: { unitId, ...(onlyActive ? { active: true } : {}) }, orderBy: { name: "asc" } });

/* ------------------------------ expediente, plantões e restrição de horário ------------------------------ */
type Range = { weekday: number; start: string; end: string };
function checkRanges(r: Range[]): string | null {
  for (const x of r) { if (!Number.isInteger(x.weekday) || x.weekday < 0 || x.weekday > 6) return "Dia da semana inválido (0 = domingo … 6 = sábado)."; if (!HHMM.test(x.start) || !HHMM.test(x.end)) return "Horário inválido (use HH:MM)."; if (toMin(x.end) <= toMin(x.start)) return "A hora de saída deve ser posterior à de entrada."; }
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].weekday === r[j].weekday && toMin(r[i].start) < toMin(r[j].end) && toMin(r[j].start) < toMin(r[i].end)) return "Há horários sobrepostos no mesmo dia da semana."; return null;
}
/** Expediente da unidade (um intervalo por dia da semana); substitui o anterior. */
export async function setUnitHours(unitId: string, entries: { weekday: number; open: string; close: string }[]) {
  if (!(await db.unit.findUnique({ where: { id: unitId } }))) return fail("Unidade inexistente."); const e = checkRanges(entries.map((x) => ({ weekday: x.weekday, start: x.open, end: x.close }))); if (e) return fail(e);
  if (new Set(entries.map((x) => x.weekday)).size !== entries.length) return fail("Informe um único intervalo de expediente por dia da semana (use plantões para horários extras).");
  await db.unitHours.deleteMany({ where: { unitId } }); for (const x of entries) await db.unitHours.create({ data: { unitId, weekday: x.weekday, open: x.open, close: x.close } }); return { ok: true as const, count: entries.length };
}
export async function unitOpenAt(unitId: string, at: Date) {
  const rows = await db.unitHours.findMany({ where: { unitId } }); if (!rows.length) return { configured: false, open: false, onCall: false };
  const h = rows.find((r) => r.weekday === at.getDay()); const m = at.getHours() * 60 + at.getMinutes(); const regular = !!h && m >= toMin(h.open) && m < toMin(h.close); const onCall = !!(await db.onCallShift.findFirst({ where: { unitId, startAt: { lte: at }, endAt: { gt: at } } }));
  return { configured: true, open: regular || onCall, onCall };
}
/** Expediente do profissional em uma unidade (entrada, saída e dias da semana); substitui o da unidade informada. */
export async function setProfessionalHours(professionalId: string, unitId: string, entries: Range[]) {
  if (!(await db.professional.findUnique({ where: { id: professionalId } }))) return fail("Profissional inexistente."); if (!(await db.unit.findUnique({ where: { id: unitId } }))) return fail("Unidade inexistente."); const e = checkRanges(entries); if (e) return fail(e);
  await db.professionalHours.deleteMany({ where: { professionalId, unitId } }); for (const x of entries) await db.professionalHours.create({ data: { professionalId, unitId, weekday: x.weekday, start: x.start, end: x.end } }); return { ok: true as const, count: entries.length };
}
/** Sem expediente cadastrado o profissional não tem restrição; com expediente, só acessa as unidades e horários cadastrados. */
export async function professionalAllowed(professionalId: string, unitId: string | null | undefined, at: Date) {
  const all = await db.professionalHours.findMany({ where: { professionalId } }); if (!all.length) return { allowed: true as const, reason: null };
  const here = unitId ? all.filter((x) => x.unitId === unitId) : all; if (!here.length) return { allowed: false as const, reason: "O profissional não tem expediente cadastrado nesta unidade." };
  const m = at.getHours() * 60 + at.getMinutes(); const ok = here.some((x) => x.weekday === at.getDay() && m >= toMin(x.start) && m < toMin(x.end));
  return ok ? { allowed: true as const, reason: null } : { allowed: false as const, reason: "Fora do expediente do profissional nesta unidade." };
}
export async function addOnCall(o: { unitId: string; professionalId: string; startAt: Date; endAt: Date; note?: string }) {
  if (!(await db.unit.findUnique({ where: { id: o.unitId } }))) return fail("Unidade inexistente."); if (!(await db.professional.findUnique({ where: { id: o.professionalId } }))) return fail("Profissional inexistente.");
  if (!(o.endAt > o.startAt)) return fail("O término do plantão deve ser posterior ao início."); if (o.endAt.getTime() - o.startAt.getTime() > 36 * 3_600_000) return fail("Um plantão não pode passar de 36 horas.");
  const clash = await db.onCallShift.findFirst({ where: { professionalId: o.professionalId, startAt: { lt: o.endAt }, endAt: { gt: o.startAt } } }); if (clash) return fail("O profissional já tem plantão neste período."); return { ok: true as const, shift: await db.onCallShift.create({ data: { unitId: o.unitId, professionalId: o.professionalId, startAt: o.startAt, endAt: o.endAt, note: o.note ?? null } }) };
}
export async function removeOnCall(id: string) { const s = await db.onCallShift.findUnique({ where: { id } }); if (!s) return fail("Plantão inexistente."); await db.onCallShift.delete({ where: { id } }); return { ok: true as const }; }
/** Escala de plantão por unidade, com profissionais e data/horário. */
export async function onCallSchedule(f: { unitId?: string; from?: Date; to?: Date } = {}) {
  const rows = await db.onCallShift.findMany({ where: { ...(f.unitId ? { unitId: f.unitId } : {}), ...(f.from ? { endAt: { gt: f.from } } : {}), ...(f.to ? { startAt: { lt: f.to } } : {}) }, orderBy: { startAt: "asc" } });
  const pr = new Map((await db.professional.findMany({ where: { id: { in: rows.map((r) => r.professionalId) } } })).map((p) => [p.id, p.name])), un = new Map((await db.unit.findMany()).map((u) => [u.id, u.name]));
  return rows.map((r) => ({ id: r.id, unit: un.get(r.unitId) ?? "—", professional: pr.get(r.professionalId) ?? "—", startAt: r.startAt, endAt: r.endAt, note: r.note }));
}

/* ------------------------------ procedimentos da unidade ------------------------------ */
export async function setUnitProcedures(unitId: string, codes: string[]) {
  if (!(await db.unit.findUnique({ where: { id: unitId } }))) return fail("Unidade inexistente."); const list = [...new Set(codes.map((c) => c.trim()).filter(Boolean))]; const found = await db.procedure.findMany({ where: { code: { in: list } } }); const miss = list.filter((c) => !found.some((f) => f.code === c)); if (miss.length) return fail(`Procedimento(s) inexistente(s): ${miss.join(", ")}.`);
  await db.unitProcedure.deleteMany({ where: { unitId } }); for (const c of list) await db.unitProcedure.create({ data: { unitId, procedureCode: c } }); return { ok: true as const, count: list.length };
}
/** Unidade sem lista cadastrada realiza qualquer procedimento; com lista, só os habilitados. */
export async function unitAllowsProcedure(unitId: string, code: string) { const rows = await db.unitProcedure.findMany({ where: { unitId } }); return rows.length === 0 || rows.some((r) => r.procedureCode === code); }

/* ------------------------------ campos adicionais ------------------------------ */
const CF_TYPES = ["TEXT", "NUMBER", "DATE", "LIST", "BOOL"];
export async function createCustomField(o: { entity: "USER" | "UNIT"; key: string; label: string; type?: string; options?: string[]; required?: boolean }) {
  if (!["USER", "UNIT"].includes(o.entity)) return fail("Entidade inválida (usuário ou unidade de saúde)."); if (!/^[a-z][a-z0-9_]{1,29}$/.test(o.key)) return fail("Identificador inválido (letras minúsculas, números e _)."); if (!o.label.trim()) return fail("Informe o nome do campo.");
  const type = o.type ?? "TEXT"; if (!CF_TYPES.includes(type)) return fail("Tipo de campo inválido."); if (type === "LIST" && !(o.options ?? []).filter(Boolean).length) return fail("Informe as opções da lista.");
  if (await db.customField.findUnique({ where: { entity_key: { entity: o.entity, key: o.key } } })) return fail("Já existe um campo com este identificador."); return { ok: true as const, field: await db.customField.create({ data: { entity: o.entity, key: o.key, label: o.label.trim(), type, options: type === "LIST" ? o.options!.map((x) => x.trim()).filter(Boolean).join(",") : null, required: !!o.required } }) };
}
function checkValue(type: string, value: string, options?: string | null): string | null {
  if (type === "NUMBER" && (value.trim() === "" || Number.isNaN(Number(value)))) return "número inválido"; if (type === "DATE") { const d = new Date(`${value}T00:00:00Z`); if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return "data inválida (AAAA-MM-DD)"; }
  if (type === "BOOL" && !["true", "false"].includes(value)) return "use true ou false"; if (type === "LIST" && !csv(options).includes(value)) return "valor fora da lista"; return null;
}
/** Grava os valores dos campos adicionais de um usuário ou unidade, validando tipo, lista e obrigatoriedade. */
export async function setCustomValues(entity: "USER" | "UNIT", entityId: string, values: Record<string, string>) {
  const exists = entity === "USER" ? await db.user.findUnique({ where: { id: entityId } }) : await db.unit.findUnique({ where: { id: entityId } }); if (!exists) return fail(entity === "USER" ? "Usuário inexistente." : "Unidade inexistente.");
  const fields = await db.customField.findMany({ where: { entity, active: true } }); const errs: string[] = [];
  for (const f of fields) { const v = values[f.key]; if (v == null || v === "") { if (f.required) errs.push(`${f.label}: obrigatório`); continue; } const e = checkValue(f.type, v, f.options); if (e) errs.push(`${f.label}: ${e}`); }
  for (const k of Object.keys(values)) if (!fields.some((f) => f.key === k)) errs.push(`Campo desconhecido: ${k}`); if (errs.length) return fail(errs.join("; "));
  for (const f of fields) { const v = values[f.key]; if (v == null || v === "") { await db.customValue.deleteMany({ where: { fieldId: f.id, entityId } }); continue; } await db.customValue.upsert({ where: { fieldId_entityId: { fieldId: f.id, entityId } }, create: { fieldId: f.id, entityId, value: v }, update: { value: v } }); }
  return { ok: true as const };
}
export async function getCustomValues(entity: "USER" | "UNIT", entityId: string) {
  const fields = await db.customField.findMany({ where: { entity, active: true }, orderBy: { label: "asc" } }); const vals = await db.customValue.findMany({ where: { entityId, fieldId: { in: fields.map((f) => f.id) } } });
  return fields.map((f) => ({ key: f.key, label: f.label, type: f.type, required: f.required, value: vals.find((v) => v.fieldId === f.id)?.value ?? null }));
}

/* ------------------------------ formulários e questionários ------------------------------ */
export async function createForm(name: string, description?: string) { if (!name.trim()) return fail("Informe o nome do formulário."); if (await db.form.findFirst({ where: { name: name.trim() } })) return fail("Já existe um formulário com este nome."); return { ok: true as const, form: await db.form.create({ data: { name: name.trim(), description: description ?? null } }) }; }
export async function updateForm(id: string, o: { name?: string; description?: string; active?: boolean }) { const f = await db.form.findUnique({ where: { id } }); if (!f) return fail("Formulário inexistente."); if (o.name != null && !o.name.trim()) return fail("Informe o nome do formulário."); await db.form.update({ where: { id }, data: { ...(o.name != null ? { name: o.name.trim() } : {}), ...(o.description != null ? { description: o.description } : {}), ...(o.active != null ? { active: o.active } : {}) } }); return { ok: true as const }; }
export async function deleteForm(id: string) { const f = await db.form.findUnique({ where: { id } }); if (!f) return fail("Formulário inexistente."); if (await db.formResponse.count({ where: { formId: id } })) return fail("O formulário já tem respostas: inative-o em vez de excluir."); await db.formQuestion.deleteMany({ where: { formId: id } }); await db.form.delete({ where: { id } }); return { ok: true as const }; }
export async function addQuestion(formId: string, q: { text: string; type?: string; options?: string[]; required?: boolean }) {
  if (!(await db.form.findUnique({ where: { id: formId } }))) return fail("Formulário inexistente."); if (!q.text.trim()) return fail("Informe o texto da pergunta."); const type = q.type ?? "TEXT"; if (!CF_TYPES.includes(type)) return fail("Tipo de pergunta inválido."); if (type === "LIST" && !(q.options ?? []).filter(Boolean).length) return fail("Informe as opções da lista.");
  const order = (await db.formQuestion.count({ where: { formId } })) + 1; return { ok: true as const, question: await db.formQuestion.create({ data: { formId, text: q.text.trim(), type, options: type === "LIST" ? q.options!.map((x) => x.trim()).filter(Boolean).join(",") : null, required: !!q.required, order } }) };
}
export async function updateQuestion(id: string, o: { text?: string; required?: boolean; options?: string[] }) { const q = await db.formQuestion.findUnique({ where: { id } }); if (!q) return fail("Pergunta inexistente."); if (o.text != null && !o.text.trim()) return fail("Informe o texto da pergunta."); await db.formQuestion.update({ where: { id }, data: { ...(o.text != null ? { text: o.text.trim() } : {}), ...(o.required != null ? { required: o.required } : {}), ...(o.options && q.type === "LIST" ? { options: o.options.join(",") } : {}) } }); return { ok: true as const }; }
export async function deleteQuestion(id: string) { const q = await db.formQuestion.findUnique({ where: { id } }); if (!q) return fail("Pergunta inexistente."); if ((await db.formResponse.count({ where: { formId: q.formId } })) > 0) return fail("O formulário já tem respostas: a pergunta não pode ser excluída."); await db.formQuestion.delete({ where: { id } }); return { ok: true as const }; }
export const formQuestions = (formId: string) => db.formQuestion.findMany({ where: { formId }, orderBy: { order: "asc" } });
export async function submitResponse(formId: string, answers: Record<string, string>, by?: string, subject?: string) {
  const f = await db.form.findUnique({ where: { id: formId } }); if (!f) return fail("Formulário inexistente."); if (!f.active) return fail("Formulário inativo."); const qs = await formQuestions(formId); const errs: string[] = [];
  for (const q of qs) { const v = answers[q.id]; if (v == null || v === "") { if (q.required) errs.push(`"${q.text}": obrigatória`); continue; } const e = checkValue(q.type, v, q.options); if (e) errs.push(`"${q.text}": ${e}`); }
  if (errs.length) return fail(errs.join("; ")); return { ok: true as const, response: await db.formResponse.create({ data: { formId, subject: subject ?? null, answers: JSON.stringify(answers), by: by ?? null } }) };
}
/** Informações cruzadas: contagem de respostas por combinação de duas perguntas do formulário. */
export async function crossTab(formId: string, questionA: string, questionB: string) {
  const qs = await formQuestions(formId); const a = qs.find((q) => q.id === questionA), b = qs.find((q) => q.id === questionB); if (!a || !b) return fail("Pergunta inexistente neste formulário."); const rs = await db.formResponse.findMany({ where: { formId } });
  const cell = new Map<string, number>(); const rowsSet = new Set<string>(), colsSet = new Set<string>(); for (const r of rs) { const ans = JSON.parse(r.answers) as Record<string, string>; const x = ans[a.id] ?? "(sem resposta)", y = ans[b.id] ?? "(sem resposta)"; rowsSet.add(x); colsSet.add(y); cell.set(`${x}|${y}`, (cell.get(`${x}|${y}`) ?? 0) + 1); }
  const rows = [...rowsSet].sort(), cols = [...colsSet].sort(); return { ok: true as const, rowLabel: a.text, colLabel: b.text, rows, cols, matrix: rows.map((x) => cols.map((y) => cell.get(`${x}|${y}`) ?? 0)), total: rs.length };
}

/* ------------------------------ metas de saúde do paciente ------------------------------ */
export const GOAL_INDICATORS: Record<string, string> = { pas: "Pressão sistólica (mmHg)", pad: "Pressão diastólica (mmHg)", peso: "Peso (kg)", imc: "IMC (kg/m²)", glicemia: "Glicemia (mg/dL)", cintura: "Cintura (cm)", fc: "Freq. cardíaca (bpm)", sat: "Saturação (%)", temp: "Temperatura (°C)" };
type Goal = { indicator: string; min?: number | null; max?: number | null; target?: number | null };
function checkGoal(g: Goal): string | null { if (!(g.indicator in GOAL_INDICATORS)) return "Indicador inválido."; if (g.min == null && g.max == null && g.target == null) return "Informe ao menos um limite (mínimo, máximo ou alvo)."; if (g.min != null && g.max != null && g.min > g.max) return "O mínimo não pode passar do máximo."; return null; }
export async function setGlobalGoals(goals: Goal[]) { for (const g of goals) { const e = checkGoal(g); if (e) return fail(`${g.indicator}: ${e}`); } if (new Set(goals.map((g) => g.indicator)).size !== goals.length) return fail("Indicador repetido nas metas globais."); await setSetting("goals.global", JSON.stringify(goals)); return { ok: true as const }; }
export async function getGlobalGoals(): Promise<Goal[]> { try { return JSON.parse(await getSetting("goals.global", "[]")); } catch { return []; } }
export async function setPatientGoal(patientId: string, g: Goal & { note?: string }) {
  if (!(await db.patient.findUnique({ where: { id: patientId } }))) return fail("Paciente não encontrado."); const e = checkGoal(g); if (e) return fail(e); const data = { min: g.min ?? null, max: g.max ?? null, target: g.target ?? null, note: g.note ?? null };
  return { ok: true as const, goal: await db.healthGoal.upsert({ where: { patientId_indicator: { patientId, indicator: g.indicator } }, create: { patientId, indicator: g.indicator, ...data }, update: data }) };
}
const num = (v?: string) => { const n = Number(String(v ?? "").replace(",", ".")); return v && Number.isFinite(n) ? n : null; };
function measures(vit: ReturnType<typeof parseVitals>) { const pa = /^(\d{2,3})\s*[/x]\s*(\d{2,3})$/.exec(vit.pa ?? ""); const peso = num(vit.peso), alt = num(vit.altura); const h = alt ? (alt > 3 ? alt / 100 : alt) : null; return { pas: pa ? +pa[1] : null, pad: pa ? +pa[2] : null, peso, imc: peso && h ? Math.round((peso / (h * h)) * 10) / 10 : null, glicemia: num(vit.glicemia), cintura: num(vit.cintura), fc: num(vit.fc), sat: num(vit.sat), temp: num(vit.temp) } as Record<string, number | null>; }
/** Compara a última medida de cada indicador (atendimentos) com a meta do paciente ou, na falta dela, a meta global. */
export async function evaluateGoals(patientId: string) {
  const own = await db.healthGoal.findMany({ where: { patientId } }); const glob = await getGlobalGoals(); const goals = new Map<string, Goal & { source: "PACIENTE" | "GLOBAL" }>(); for (const g of glob) goals.set(g.indicator, { ...g, source: "GLOBAL" }); for (const g of own) goals.set(g.indicator, { indicator: g.indicator, min: g.min, max: g.max, target: g.target, source: "PACIENTE" });
  const encs = await db.encounter.findMany({ where: { patientId, vitals: { not: null } }, orderBy: { arrivedAt: "desc" }, take: 20 }); const out = [];
  for (const [ind, g] of goals) { let value: number | null = null, at: Date | null = null; for (const e of encs) { const m = measures(parseVitals(e.vitals))[ind]; if (m != null) { value = m; at = e.arrivedAt; break; } }
    const status = value == null ? "SEM_MEDIDA" : (g.min != null && value < g.min) || (g.max != null && value > g.max) ? "FORA_DA_META" : "NA_META"; out.push({ indicator: ind, label: GOAL_INDICATORS[ind], source: g.source, min: g.min ?? null, max: g.max ?? null, target: g.target ?? null, value, at, status, gap: value != null && g.target != null ? Math.round((value - g.target) * 10) / 10 : null }); }
  return out.sort((a, b) => a.indicator.localeCompare(b.indicator));
}

/* ------------------------------ priorização de atendimentos ------------------------------ */
export async function addAgeRule(o: { label: string; minAge: number; maxAge?: number | null; priority?: number }) {
  if (!o.label.trim()) return fail("Informe a descrição da regra."); if (!Number.isInteger(o.minAge) || o.minAge < 0 || o.minAge > 120) return fail("Idade inicial inválida."); if (o.maxAge != null && (!Number.isInteger(o.maxAge) || o.maxAge < o.minAge)) return fail("A idade final deve ser igual ou maior que a inicial."); const p = o.priority ?? 2; if (![1, 2, 3, 4].includes(p)) return fail("Prioridade inválida (1 a 4).");
  return { ok: true as const, rule: await db.agePriorityRule.create({ data: { label: o.label.trim(), minAge: o.minAge, maxAge: o.maxAge ?? null, priority: p } }) };
}
export async function setUnitPriority(unitId: string, enabled: boolean) { if (!(await db.unit.findUnique({ where: { id: unitId } }))) return fail("Unidade inexistente."); await db.unit.update({ where: { id: unitId }, data: { priorityEnabled: enabled } }); return { ok: true as const }; }
/** Prioridade do paciente no local de atendimento: menor número = mais prioritário; local sem priorização não classifica. */
export async function agePriorityFor(patientId: string, unitId: string | null | undefined, at = new Date()) {
  const p = await db.patient.findUnique({ where: { id: patientId } }); if (!p) return null; if (unitId) { const u = await db.unit.findUnique({ where: { id: unitId } }); if (u && !u.priorityEnabled) return { priority: null as number | null, applied: false, reasons: [] as string[] }; }
  let age = at.getFullYear() - p.birthDate.getFullYear(); if (at.getMonth() < p.birthDate.getMonth() || (at.getMonth() === p.birthDate.getMonth() && at.getDate() < p.birthDate.getDate())) age--;
  const rules = (await db.agePriorityRule.findMany({ where: { active: true } })).filter((r) => age >= r.minAge && (r.maxAge == null || age <= r.maxAge)); if (!rules.length) return { priority: null, applied: true, reasons: [] };
  return { priority: Math.min(...rules.map((r) => r.priority)), applied: true, reasons: rules.map((r) => `${r.label} (${age} anos)`) };
}

/* ------------------------------ acesso às listas de espera por operador ------------------------------ */
export async function setOperatorWaitlistAccess(userId: string, o: { specialtyIds?: string[]; procedureCodes?: string[] }) {
  if (!(await db.user.findUnique({ where: { id: userId } }))) return fail("Operador inexistente."); const sp = [...new Set(o.specialtyIds ?? [])], pc = [...new Set(o.procedureCodes ?? [])];
  if (sp.length && (await db.specialty.count({ where: { id: { in: sp } } })) !== sp.length) return fail("Especialidade inexistente."); if (pc.length && (await db.procedure.count({ where: { code: { in: pc } } })) !== pc.length) return fail("Procedimento/exame inexistente.");
  await db.user.update({ where: { id: userId }, data: { waitlistSpecialtyIds: sp.join(",") || null, waitlistProcedureCodes: pc.join(",") || null } }); return { ok: true as const };
}
/** Aplica a restrição do operador: consultas só das especialidades liberadas; exames/procedimentos só dos liberados. */
export function filterWaitlistForOperator<T extends { kind: string; specialtyId: string | null; procedureCode: string | null }>(rows: T[], u: { waitlistSpecialtyIds?: string | null; waitlistProcedureCodes?: string | null }) {
  const sp = csv(u.waitlistSpecialtyIds), pc = csv(u.waitlistProcedureCodes); if (!sp.length && !pc.length) return rows;
  return rows.filter((r) => (r.kind === "CONSULTA" ? !sp.length || (!!r.specialtyId && sp.includes(r.specialtyId)) : !pc.length || (!!r.procedureCode && pc.includes(r.procedureCode))));
}

/* ------------------------------ extratos de assistência ------------------------------ */
export type Extract = { atendimentos: number; medicamentos: number; encaminhamentos: number; vacinas: number; exames: number; odonto: number; agendamentos: number; transportes: number; internacoes: number };
async function countsFor(f: { patientIds?: string[]; unitId?: string; from: Date; to: Date }): Promise<Extract> {
  let tripPatients = f.patientIds; if (!tripPatients && f.unitId) tripPatients = [...new Set((await db.encounter.findMany({ where: { unitId: f.unitId, status: "FINALIZADO", endedAt: { gte: dayStart(f.from), lt: addDays(dayStart(f.to), 1) } }, select: { patientId: true } })).map((e) => e.patientId))];
  const pw = f.patientIds ? { patientId: { in: f.patientIds } } : {}; const uw = f.unitId ? { unitId: f.unitId } : {}; const to = addDays(dayStart(f.to), 1), from = dayStart(f.from);
  const [atend, saidas, enc, vac, exa, odo, ag, trips, aih] = await Promise.all([
    db.encounter.count({ where: { status: "FINALIZADO", endedAt: { gte: from, lt: to }, ...pw, ...uw } }),
    db.stockMovement.findMany({ where: { type: "SAIDA", at: { gte: from, lt: to }, ...(f.patientIds ? { patientId: { in: f.patientIds } } : { patientId: { not: null } }), ...uw }, select: { qty: true } }),
    db.waitlistEntry.count({ where: { requestedAt: { gte: from, lt: to }, ...pw, ...(f.unitId ? { originUnit: f.unitId } : {}) } }),
    db.vaccineApplication.count({ where: { date: { gte: from, lt: to }, ...pw, ...uw } }),
    db.examRequest.count({ where: { status: "RESULTADO", createdAt: { gte: from, lt: to }, encounter: { ...pw, ...uw } } }),
    db.dentalEntry.count({ where: { kind: "PROCEDIMENTO", status: "REALIZADO", doneAt: { gte: from, lt: to }, ...pw, ...uw } }),
    db.appointment.count({ where: { date: { gte: from, lt: to }, status: { not: "CANCELADO" }, ...pw, ...uw } }),
    db.trip.findMany({ where: { date: { gte: from, lt: to } }, select: { id: true } }).then((ts) => db.tripBooking.count({ where: { tripId: { in: ts.map((t) => t.id) }, status: { in: ["AGENDADO", "COMPARECEU"] }, ...(tripPatients ? { patientId: { in: tripPatients } } : {}) } })),
    db.waitlistEntry.count({ where: { laudoType: "AIH", requestedAt: { gte: from, lt: to }, ...pw, ...(f.unitId ? { originUnit: f.unitId } : {}) } }),
  ]);
  return { atendimentos: atend, medicamentos: saidas.reduce((s, x) => s + x.qty, 0), encaminhamentos: enc, vacinas: vac, exames: exa, odonto: odo, agendamentos: ag, transportes: trips, internacoes: aih };
}
/** Extrato de uma unidade de saúde no período, com todas as assistências em um único relatório. */
export async function unitExtract(unitId: string, from: Date, to: Date) { const u = await db.unit.findUnique({ where: { id: unitId } }); if (!u) return null; return { unit: u.name, from, to, ...(await countsFor({ unitId, from, to })) }; }
/** Resumo geral das assistências prestadas nas unidades (uma linha por unidade e total). */
export async function assistanceSummary(from: Date, to: Date) {
  const units = await db.unit.findMany({ orderBy: { name: "asc" } }); const rows = []; for (const u of units) rows.push({ unit: u.name, ...(await countsFor({ unitId: u.id, from, to })) });
  const total = rows.reduce<Extract>((s, r) => ({ atendimentos: s.atendimentos + r.atendimentos, medicamentos: s.medicamentos + r.medicamentos, encaminhamentos: s.encaminhamentos + r.encaminhamentos, vacinas: s.vacinas + r.vacinas, exames: s.exames + r.exames, odonto: s.odonto + r.odonto, agendamentos: s.agendamentos + r.agendamentos, transportes: s.transportes + r.transportes, internacoes: s.internacoes + r.internacoes }), { atendimentos: 0, medicamentos: 0, encaminhamentos: 0, vacinas: 0, exames: 0, odonto: 0, agendamentos: 0, transportes: 0, internacoes: 0 }); return { rows: rows.filter((r) => Object.values(r).some((v) => typeof v === "number" && v > 0)), total };
}
/** Resumo das assistências do paciente (e, opcionalmente, da família) no período. */
export async function patientAssistance(patientId: string, from: Date, to: Date, includeFamily = false) {
  const p = await db.patient.findUnique({ where: { id: patientId } }); if (!p) return null; let ids = [patientId];
  if (includeFamily) { const fm = await db.familyMember.findMany({ where: { patientId, until: null } }); if (fm.length) ids = [...new Set((await db.familyMember.findMany({ where: { familyId: { in: fm.map((x) => x.familyId) }, until: null } })).map((x) => x.patientId))]; }
  const names = new Map((await db.patient.findMany({ where: { id: { in: ids } } })).map((x) => [x.id, x.name])); const per = []; for (const id of ids) per.push({ patient: names.get(id) ?? id, ...(await countsFor({ patientIds: [id], from, to })) });
  return { patient: p.name, familyMembers: ids.length, per, total: per.reduce<Extract>((s, r) => ({ atendimentos: s.atendimentos + r.atendimentos, medicamentos: s.medicamentos + r.medicamentos, encaminhamentos: s.encaminhamentos + r.encaminhamentos, vacinas: s.vacinas + r.vacinas, exames: s.exames + r.exames, odonto: s.odonto + r.odonto, agendamentos: s.agendamentos + r.agendamentos, transportes: s.transportes + r.transportes, internacoes: s.internacoes + r.internacoes }), { atendimentos: 0, medicamentos: 0, encaminhamentos: 0, vacinas: 0, exames: 0, odonto: 0, agendamentos: 0, transportes: 0, internacoes: 0 }) };
}

/* ------------------------------ utilidades ------------------------------ */
/** Localiza o usuário por nome de acesso, e-mail ou CPF (com ou sem máscara). */
export async function findUserByIdentifier(ident: string) {
  const v = ident.trim(); if (!v) return null; const digits = onlyDigits(v); return db.user.findFirst({ where: { OR: [{ username: v.toLowerCase() }, { email: v.toLowerCase() }, ...(digits.length === 11 ? [{ cpf: digits }] : [])] } });
}
/** Busca mensagens recebidas ou enviadas por assunto ou texto. */
export async function searchMessages(userId: string, q: string, folder: "inbox" | "sent" = "inbox") {
  const t = q.trim(); const base = folder === "inbox" ? { toId: userId, deletedByTo: false } : { fromId: userId }; return db.message.findMany({ where: { ...base, ...(t ? { OR: [{ subject: { contains: t } }, { body: { contains: t } }] } : {}) }, orderBy: { at: "desc" } });
}
/** Notas e lembretes do paciente, a incluir na impressão do prontuário. */
export async function printableNotes(patientId: string) { return (await db.patientNote.findMany({ where: { patientId }, orderBy: { at: "asc" } })).map((n) => ({ at: n.at, by: n.userName, text: n.text })); }
