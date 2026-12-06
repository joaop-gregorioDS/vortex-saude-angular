import { db, getSetting, setSetting } from "./db";
import { collectProduction, buildBpa, buildCds, type Prod } from "./billing";
import { distributeByPopulation } from "./agendaCore";

/** Núcleo do faturamento (onda 5): limites de gastos, PPI, contratos, faturas, relatórios, consistência e exportações. */

const r2 = (n: number) => Math.round(n * 100) / 100;
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const csv = (v?: string | null) => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);
const compOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const compRange = (comp: string) => { const [y, m] = comp.split("-").map(Number); return { from: new Date(y, m - 1, 1), to: new Date(y, m, 1) }; };
const validComp = (c: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(c);
async function hist(entity: "LIMITE" | "PPI" | "CONTRATO", unitId: string | null, ref: string | null, detail: Record<string, unknown>, by?: string) { await db.limitHistory.create({ data: { entity, unitId, ref, detail: JSON.stringify(detail), by: by ?? null } }); }
const warnPct = async () => Number(await getSetting("bill.warnPct", "90")) || 90;

/* ------------------------------ configuração por unidade ------------------------------ */
export async function setUnitBilling(unitId: string, f: { billsBpa?: boolean; controlsContracts?: boolean; spendControl?: boolean; defaulting?: boolean; adminFeePct?: number | null; population?: number | null }) {
  if (f.adminFeePct != null && (f.adminFeePct < 0 || f.adminFeePct > 100)) return { ok: false as const, error: "Taxa administrativa deve estar entre 0 e 100%." };
  if (f.population != null && f.population < 0) return { ok: false as const, error: "População inválida." };
  return { ok: true as const, unit: await db.unit.update({ where: { id: unitId }, data: f }) };
}
/** Prestador e convênio usados para faturar exames/consultas de cada unidade de atendimento. */
export async function setUnitService(unitId: string, kind: "EXAME" | "CONSULTA", contractId: string | null, covenant?: string | null) {
  const u = await db.unit.findUnique({ where: { id: unitId } }); if (!u) return { ok: false as const, error: "Unidade inexistente." };
  if (!u.controlsContracts && contractId) return { ok: false as const, error: "A unidade não atua com controle de contratos." };
  if (contractId && !(await db.contract.findUnique({ where: { id: contractId } }))) return { ok: false as const, error: "Contrato inexistente." };
  const ex = await db.unitService.findUnique({ where: { unitId_kind: { unitId, kind } } });
  return { ok: true as const, service: ex ? await db.unitService.update({ where: { id: ex.id }, data: { contractId, covenant: covenant ?? null } }) : await db.unitService.create({ data: { unitId, kind, contractId, covenant: covenant ?? null } }) };
}

/* ------------------------------ limite de gastos ------------------------------ */
export type Mode = "IGNORAR" | "ALERTAR" | "BLOQUEAR";
export const ROUTINES = ["AGENDAMENTO", "REGULACAO", "EXAMES", "CONSULTAS", "PROCEDIMENTOS"];
export async function setRoutine(routine: string, mode: Mode) { const m = JSON.parse(await getSetting("bill.routines", "{}")) as Record<string, Mode>; m[routine] = mode; await setSetting("bill.routines", JSON.stringify(m)); }
export async function routineMode(routine: string): Promise<Mode> { const m = JSON.parse(await getSetting("bill.routines", "{}")) as Record<string, Mode>; return m[routine] ?? "BLOQUEAR"; }

export async function setLimit(o: { unitId: string; year: number; month: number; groupName?: string; valueLimit: number; qtyLimit: number; by?: string }) {
  if (o.month < 1 || o.month > 12 || o.valueLimit < 0 || o.qtyLimit < 0 || !Number.isInteger(o.qtyLimit)) return { ok: false as const, error: "Mês, valor ou quantidade inválidos." };
  const g = o.groupName ?? ""; const where = { unitId_year_month_groupName: { unitId: o.unitId, year: o.year, month: o.month, groupName: g } };
  const before = await db.spendLimit.findUnique({ where });
  const lim = before ? await db.spendLimit.update({ where: { id: before.id }, data: { valueLimit: o.valueLimit, qtyLimit: o.qtyLimit } }) : await db.spendLimit.create({ data: { unitId: o.unitId, year: o.year, month: o.month, groupName: g, valueLimit: o.valueLimit, qtyLimit: o.qtyLimit } });
  await hist("LIMITE", o.unitId, lim.id, { acao: before ? "ALTERACAO" : "INCLUSAO", ano: o.year, mes: o.month, grupo: g, de: before ? { valor: before.valueLimit, qtd: before.qtyLimit } : null, para: { valor: o.valueLimit, qtd: o.qtyLimit } }, o.by);
  return { ok: true as const, limit: lim };
}
/** Programação anual: valores e quantidades mês a mês para a unidade. */
export async function planYear(o: { unitId: string; year: number; months: { month: number; value: number; qty: number }[]; groupName?: string; by?: string }) {
  for (const m of o.months) { const r = await setLimit({ unitId: o.unitId, year: o.year, month: m.month, groupName: o.groupName, valueLimit: m.value, qtyLimit: m.qty, by: o.by }); if (!r.ok) return r; }
  return { ok: true as const, months: o.months.length };
}
/** Limite adicional com valor, quantidade e situação; só limites ativos entram na disponibilidade. */
export async function addExtra(limitId: string, o: { value: number; qty: number; status?: "ATIVO" | "SUSPENSO"; by?: string }) {
  const l = await db.spendLimit.findUnique({ where: { id: limitId } }); if (!l) return { ok: false as const, error: "Limite inexistente." };
  if (o.value < 0 || o.qty < 0) return { ok: false as const, error: "Valores adicionais inválidos." };
  const active = (o.status ?? "ATIVO") === "ATIVO";
  const up = active ? await db.spendLimit.update({ where: { id: l.id }, data: { extraValue: { increment: o.value }, extraQty: { increment: o.qty } } }) : l;
  await hist("LIMITE", l.unitId, l.id, { acao: "LIMITE_ADICIONAL", valor: o.value, qtd: o.qty, situacao: o.status ?? "ATIVO" }, o.by);
  return { ok: true as const, limit: up };
}
export async function consume(o: { routine: string; unitId: string; date: Date; qty: number; value: number; groupName?: string }) {
  const unit = await db.unit.findUnique({ where: { id: o.unitId } });
  if (!unit?.spendControl) return { level: "LIVRE" as const, applied: false, message: null as string | null };
  const mode = await routineMode(o.routine); if (mode === "IGNORAR") return { level: "LIVRE" as const, applied: false, message: null };
  const bad = (msg: string) => (mode === "BLOQUEAR" ? { level: "BLOQUEIO" as const, applied: false, message: msg } : null);
  if (unit.defaulting) { const b = bad("Unidade de origem inadimplente: limites bloqueados."); if (b) return b; }
  const lim = await db.spendLimit.findUnique({ where: { unitId_year_month_groupName: { unitId: o.unitId, year: o.date.getFullYear(), month: o.date.getMonth() + 1, groupName: o.groupName ?? "" } } });
  if (!lim || lim.status !== "ATIVO") return bad("Sem limite ativo programado para a competência.") ?? { level: "ALERTA" as const, applied: false, message: "Sem limite ativo programado para a competência." };
  const totV = lim.valueLimit + lim.extraValue, totQ = lim.qtyLimit + lim.extraQty;
  const over = lim.usedValue + o.value > totV + 1e-9 || lim.usedQty + o.qty > totQ;
  if (over) { const b = bad(`Indisponibilidade de limite: disponível ${r2(totV - lim.usedValue)} / ${totQ - lim.usedQty} un.`); if (b) return b; }
  const up = await db.spendLimit.update({ where: { id: lim.id }, data: { usedValue: { increment: o.value }, usedQty: { increment: o.qty } } });
  const pct = Math.max(totV ? (up.usedValue / totV) * 100 : 0, totQ ? (up.usedQty / totQ) * 100 : 0);
  if (over) return { level: "ALERTA" as const, applied: true, message: "Limite excedido (rotina em modo alerta)." };
  if (pct >= (await warnPct())) return { level: "ALERTA" as const, applied: true, message: `Limite próximo: ${Math.round(pct)}% utilizado.` };
  return { level: "LIVRE" as const, applied: true, message: null };
}
export async function limitView(unitId: string, year: number) {
  const rows = await db.spendLimit.findMany({ where: { unitId, year } });
  const months = Array.from({ length: 12 }, (_, i) => { const r = rows.filter((x) => x.month === i + 1 && x.status === "ATIVO"); const v = r.reduce((s, x) => s + x.valueLimit + x.extraValue, 0), q = r.reduce((s, x) => s + x.qtyLimit + x.extraQty, 0), uv = r.reduce((s, x) => s + x.usedValue, 0), uq = r.reduce((s, x) => s + x.usedQty, 0); return { month: i + 1, valueLimit: r2(v), qtyLimit: q, usedValue: r2(uv), usedQty: uq, availValue: r2(v - uv), availQty: q - uq }; });
  const t = months.reduce((a, m) => ({ valueLimit: a.valueLimit + m.valueLimit, qtyLimit: a.qtyLimit + m.qtyLimit, usedValue: a.usedValue + m.usedValue, usedQty: a.usedQty + m.usedQty }), { valueLimit: 0, qtyLimit: 0, usedValue: 0, usedQty: 0 });
  return { months, annual: { ...t, valueLimit: r2(t.valueLimit), usedValue: r2(t.usedValue), availValue: r2(t.valueLimit - t.usedValue), availQty: t.qtyLimit - t.usedQty } };
}
/** Controle por grupo de especialidades (grupo informado ao programar o limite). */
export async function limitsByGroup(unitId: string, year: number) {
  const rows = await db.spendLimit.findMany({ where: { unitId, year } }); const g = new Map<string, { valueLimit: number; qtyLimit: number; usedValue: number; usedQty: number }>();
  for (const r of rows) { const x = g.get(r.groupName || "(geral)") ?? { valueLimit: 0, qtyLimit: 0, usedValue: 0, usedQty: 0 }; x.valueLimit += r.valueLimit + r.extraValue; x.qtyLimit += r.qtyLimit + r.extraQty; x.usedValue += r.usedValue; x.usedQty += r.usedQty; g.set(r.groupName || "(geral)", x); }
  return [...g].map(([group, x]) => ({ group, ...x, valueLimit: r2(x.valueLimit), usedValue: r2(x.usedValue), availValue: r2(x.valueLimit - x.usedValue), availQty: x.qtyLimit - x.usedQty }));
}
export const limitHistory = (unitId: string) => db.limitHistory.findMany({ where: { unitId }, orderBy: { at: "desc" } });
/** Planejamento de anos subsequentes: copia a programação aplicando um fator. */
export async function cloneYear(o: { unitId: string; fromYear: number; toYear: number; factor?: number; by?: string }) {
  if (o.toYear <= o.fromYear) return { ok: false as const, error: "O ano de destino deve ser posterior ao de origem." };
  const src = await db.spendLimit.findMany({ where: { unitId: o.unitId, year: o.fromYear } }); if (!src.length) return { ok: false as const, error: "Não há programação no ano de origem." };
  const f = o.factor ?? 1; let n = 0;
  for (const s of src) { const r = await setLimit({ unitId: o.unitId, year: o.toYear, month: s.month, groupName: s.groupName, valueLimit: r2(s.valueLimit * f), qtyLimit: Math.round(s.qtyLimit * f), by: o.by }); if (r.ok) n++; }
  return { ok: true as const, copied: n };
}

/* ------------------------------ PPI ------------------------------ */
export async function createAggregate(name: string, codes: string[], status: "ATIVO" | "INATIVO" = "ATIVO") {
  if (!name.trim() || !codes.length) return { ok: false as const, error: "Informe nome e ao menos um procedimento." };
  const found = await db.procedure.count({ where: { code: { in: codes } } }); if (found !== codes.length) return { ok: false as const, error: "Procedimento SIGTAP inexistente no agregado." };
  return { ok: true as const, aggregate: await db.ppiAggregate.create({ data: { name: name.trim(), codes: codes.join(","), status } }) };
}
export async function savePpi(o: { year: number; month: number; destCity: string; unitId?: string; procedureCode?: string; aggregateId?: string; qty: number; value: number; specialtyId?: string; by?: string }) {
  if (!o.procedureCode && !o.aggregateId) return { ok: false as const, error: "Informe o procedimento ou o agregado." };
  if (o.qty < 0 || o.value < 0 || !Number.isInteger(o.qty) || o.month < 1 || o.month > 12) return { ok: false as const, error: "Quantidade, valor ou mês inválidos." };
  let agg = "";
  if (o.procedureCode) { const p = await db.procedure.findUnique({ where: { code: o.procedureCode } }); if (!p) return { ok: false as const, error: "Procedimento SIGTAP inexistente." }; if (o.specialtyId && p.kind !== "CONSULTA") return { ok: false as const, error: "O vínculo com especialidade exige procedimento de consulta." }; }
  if (o.aggregateId) { const a = await db.ppiAggregate.findUnique({ where: { id: o.aggregateId } }); if (!a) return { ok: false as const, error: "Agregado inexistente." }; agg = a.name; }
  const row = await db.ppi.create({ data: { year: o.year, month: o.month, destCity: o.destCity, procedureCode: o.procedureCode ?? null, aggregateId: o.aggregateId ?? null, agg: agg || null, unitId: o.unitId ?? null, qty: o.qty, value: o.value, specialtyId: o.specialtyId ?? null } });
  await hist("PPI", o.unitId ?? null, row.id, { acao: "INCLUSAO", ano: o.year, mes: o.month, municipio: o.destCity, procedimento: o.procedureCode, agregado: agg, qtd: o.qty, valor: o.value }, o.by);
  return { ok: true as const, ppi: row };
}
export async function setPpiStatus(id: string, status: "ATIVO" | "SUSPENSO", by?: string) { const r = await db.ppi.update({ where: { id }, data: { status } }); await hist("PPI", r.unitId, id, { acao: "SITUACAO", situacao: status }, by); return r; }
export async function addPpiExtra(id: string, o: { qty: number; value: number; by?: string }) { if (o.qty < 0 || o.value < 0) return { ok: false as const, error: "Valores inválidos." }; const r = await db.ppi.update({ where: { id }, data: { extraQty: { increment: o.qty }, extraValue: { increment: o.value } } }); await hist("PPI", r.unitId, id, { acao: "LIMITE_ADICIONAL", qtd: o.qty, valor: o.value }, o.by); return { ok: true as const, ppi: r }; }
/** Dedução de quantidade e valor da PPI (por procedimento ou agregado) ao utilizar a rotina. */
export async function ppiConsume(o: { year: number; month: number; destCity: string; code: string; qty: number; value: number; unitId?: string; routine?: string }) {
  const mode = o.routine ? await routineMode(o.routine) : "BLOQUEAR"; if (mode === "IGNORAR") return { ok: true as const, ignored: true as const, warning: null as string | null };
  const aggs = (await db.ppiAggregate.findMany({ where: { status: "ATIVO" } })).filter((a) => csv(a.codes).includes(o.code)).map((a) => a.id);
  const rows = await db.ppi.findMany({ where: { year: o.year, month: o.month, destCity: o.destCity, status: "ATIVO", OR: [{ procedureCode: o.code }, { aggregateId: { in: aggs } }] }, orderBy: { id: "asc" } });
  const row = rows.filter((r) => !r.unitId || !o.unitId || r.unitId === o.unitId).find((r) => r.qty + r.extraQty - r.usedQty >= o.qty && r.value + r.extraValue - r.usedValue >= o.value - 1e-9);
  if (!row) { const msg = rows.length ? "PPI sem disponibilidade para o procedimento/agregado no mês." : "Procedimento não pactuado para o município na competência."; return mode === "ALERTAR" ? { ok: true as const, ignored: true as const, warning: msg } : { ok: false as const, error: msg }; }
  const up = await db.ppi.update({ where: { id: row.id }, data: { usedQty: { increment: o.qty }, usedValue: { increment: o.value } } });
  return { ok: true as const, ignored: false as const, warning: null as string | null, ppi: up, availQty: up.qty + up.extraQty - up.usedQty };
}
export async function ppiView(year: number, f: { destCity?: string; unitId?: string } = {}) {
  const rows = await db.ppi.findMany({ where: { year, ...(f.destCity ? { destCity: f.destCity } : {}), ...(f.unitId ? { unitId: f.unitId } : {}) }, orderBy: [{ month: "asc" }, { destCity: "asc" }] });
  const months = Array.from({ length: 12 }, (_, i) => { const r = rows.filter((x) => x.month === i + 1 && x.status === "ATIVO"); return { month: i + 1, qty: r.reduce((s, x) => s + x.qty + x.extraQty, 0), value: r2(r.reduce((s, x) => s + x.value + x.extraValue, 0)), usedQty: r.reduce((s, x) => s + x.usedQty, 0), usedValue: r2(r.reduce((s, x) => s + x.usedValue, 0)) }; });
  const ann = months.reduce((a, m) => ({ qty: a.qty + m.qty, value: a.value + m.value, usedQty: a.usedQty + m.usedQty, usedValue: a.usedValue + m.usedValue }), { qty: 0, value: 0, usedQty: 0, usedValue: 0 });
  return { rows: rows.map((r) => ({ ...r, availQty: r.qty + r.extraQty - r.usedQty, availValue: r2(r.value + r.extraValue - r.usedValue) })), months, annual: { ...ann, value: r2(ann.value), usedValue: r2(ann.usedValue), availQty: ann.qty - ann.usedQty, availValue: r2(ann.value - ann.usedValue) } };
}
/** Clona a pactuação de um mês para uma ou mais competências posteriores (sem duplicar). */
export async function clonePpi(o: { year: number; fromMonth: number; toMonths: number[]; toYear?: number; by?: string }) {
  const src = await db.ppi.findMany({ where: { year: o.year, month: o.fromMonth } }); if (!src.length) return { ok: false as const, error: "Não há pactuação na competência de origem." };
  const ty = o.toYear ?? o.year; let n = 0;
  for (const m of o.toMonths) { if (ty === o.year && m <= o.fromMonth) continue; for (const p of src) { const ex = await db.ppi.findFirst({ where: { year: ty, month: m, destCity: p.destCity, procedureCode: p.procedureCode, aggregateId: p.aggregateId, unitId: p.unitId } }); if (ex) continue; await db.ppi.create({ data: { year: ty, month: m, destCity: p.destCity, procedureCode: p.procedureCode, aggregateId: p.aggregateId, agg: p.agg, unitId: p.unitId, qty: p.qty, value: p.value, specialtyId: p.specialtyId } }); n++; } }
  await hist("PPI", null, null, { acao: "CLONAGEM", de: `${o.year}-${o.fromMonth}`, para: o.toMonths.map((m) => `${ty}-${m}`), registros: n }, o.by);
  return { ok: true as const, created: n };
}
export const ppiHistory = (unitId?: string) => db.limitHistory.findMany({ where: { entity: "PPI", ...(unitId ? { unitId } : {}) }, orderBy: { at: "desc" } });

/* ------------------------------ contratos, aditivos, impostos, uso ------------------------------ */
export async function saveContract(o: { provider: string; cnpj?: string; validUntil?: Date; limitValue: number; limitQty: number; fundSource?: string; covenant?: string; status?: "VIGENTE" | "PROSPECTO" | "ENCERRADO"; items?: { code: string; value: number; limitQty?: number }[]; taxes?: { name: string; pct: number }[] }) {
  if (!o.provider.trim()) return { ok: false as const, error: "Informe o prestador." };
  if (o.limitValue < 0 || o.limitQty < 0) return { ok: false as const, error: "Limites inválidos." };
  for (const t of o.taxes ?? []) if (t.pct < 0 || t.pct > 100) return { ok: false as const, error: `Alíquota inválida: ${t.name}.` };
  const codes = (o.items ?? []).map((i) => i.code); if (codes.length && (await db.procedure.count({ where: { code: { in: codes } } })) !== new Set(codes).size) return { ok: false as const, error: "Procedimento SIGTAP inexistente na relação do contrato." };
  const c = await db.contract.create({ data: { provider: o.provider.trim(), cnpj: o.cnpj ?? null, validUntil: o.validUntil ?? null, limitValue: o.limitValue, limitQty: o.limitQty, fundSource: o.fundSource ?? null, covenant: o.covenant ?? null, status: o.status ?? "VIGENTE" } });
  for (const i of o.items ?? []) await db.contractItem.create({ data: { contractId: c.id, code: i.code, value: i.value, limitQty: i.limitQty ?? null } });
  for (const t of o.taxes ?? []) await db.contractTax.create({ data: { contractId: c.id, name: t.name, pct: t.pct } });
  return { ok: true as const, contract: c };
}
export async function setItemValue(contractId: string, code: string, value: number) {
  if (value < 0) return { ok: false as const, error: "Valor inválido." };
  if (!(await db.procedure.findUnique({ where: { code } }))) return { ok: false as const, error: "Procedimento SIGTAP inexistente." };
  const ex = await db.contractItem.findFirst({ where: { contractId, code } });
  return { ok: true as const, item: ex ? await db.contractItem.update({ where: { id: ex.id }, data: { value } }) : await db.contractItem.create({ data: { contractId, code, value } }) };
}
export async function addAddendum(o: { contractId: string; addValue?: number; addQty?: number; newValidUntil?: Date; note?: string; by?: string }) {
  const c = await db.contract.findUnique({ where: { id: o.contractId } }); if (!c) return { ok: false as const, error: "Contrato inexistente." };
  if ((o.addValue ?? 0) < 0 || (o.addQty ?? 0) < 0) return { ok: false as const, error: "Aditivo inválido." };
  if (o.newValidUntil && c.validUntil && o.newValidUntil <= c.validUntil) return { ok: false as const, error: "A nova vigência deve ser posterior à atual." };
  const ad = await db.contractAddendum.create({ data: { contractId: c.id, addValue: o.addValue ?? 0, addQty: o.addQty ?? 0, newValidUntil: o.newValidUntil ?? null, note: o.note ?? null, by: o.by ?? null } });
  const up = await db.contract.update({ where: { id: c.id }, data: { limitValue: { increment: o.addValue ?? 0 }, limitQty: { increment: o.addQty ?? 0 }, ...(o.newValidUntil ? { validUntil: o.newValidUntil } : {}) } });
  return { ok: true as const, addendum: ad, contract: up };
}
export async function recordUsage(o: { contractId: string; competence: string; code: string; qty: number; performed?: boolean; unitId?: string; professional?: string; specialty?: string; date?: Date }) {
  const c = await db.contract.findUnique({ where: { id: o.contractId } }); if (!c) return { ok: false as const, error: "Contrato inexistente." };
  if (!validComp(o.competence) || !Number.isInteger(o.qty) || o.qty < 1) return { ok: false as const, error: "Competência ou quantidade inválidas." };
  if (c.status !== "VIGENTE") return { ok: false as const, error: "Contrato não vigente." };
  if (c.validUntil && (o.date ?? new Date()) > c.validUntil) return { ok: false as const, error: "Contrato vencido." };
  const items = await db.contractItem.findMany({ where: { contractId: c.id } }); const it = items.find((i) => i.code === o.code);
  if (items.length && !it) return { ok: false as const, error: "Procedimento não consta na relação do contrato." };
  const proc = await db.procedure.findUnique({ where: { code: o.code } }); const unitValue = it?.value ?? proc?.value ?? 0; const value = r2(unitValue * o.qty);
  if (c.usedValue + value > c.limitValue + 1e-9 || c.usedQty + o.qty > c.limitQty) return { ok: false as const, error: "Limite físico/financeiro do contrato esgotado." };
  const u = await db.contractUsage.create({ data: { contractId: c.id, competence: o.competence, code: o.code, qty: o.qty, value, performed: o.performed ?? true, unitId: o.unitId ?? null, professional: o.professional ?? null, specialty: o.specialty ?? null } });
  const up = await db.contract.update({ where: { id: c.id }, data: { usedValue: { increment: value }, usedQty: { increment: o.qty } } });
  const pct = Math.max((up.usedValue / (up.limitValue || 1)) * 100, (up.usedQty / (up.limitQty || 1)) * 100);
  return { ok: true as const, usage: u, warning: pct >= (await warnPct()) ? `Contrato com ${Math.round(pct)}% do limite utilizado.` : null };
}
export async function contractAvailability(id: string) { const c = await db.contract.findUnique({ where: { id } }); if (!c) return null; return { limitValue: c.limitValue, limitQty: c.limitQty, usedValue: r2(c.usedValue), usedQty: c.usedQty, availValue: r2(c.limitValue - c.usedValue), availQty: c.limitQty - c.usedQty }; }
export async function contractMonthly(id: string, year: number) {
  const us = (await db.contractUsage.findMany({ where: { contractId: id, competence: { startsWith: `${year}-` } } }));
  return Array.from({ length: 12 }, (_, i) => { const m = `${year}-${String(i + 1).padStart(2, "0")}`; const r = us.filter((x) => x.competence === m); return { month: i + 1, qty: r.reduce((s, x) => s + x.qty, 0), value: r2(r.reduce((s, x) => s + x.value, 0)) }; });
}
export const contractAddenda = (id: string) => db.contractAddendum.findMany({ where: { contractId: id }, orderBy: { at: "asc" } });
export async function netOfTaxes(id: string, gross: number) { const t = await db.contractTax.findMany({ where: { contractId: id } }); const taxes = r2(t.reduce((s, x) => s + (gross * x.pct) / 100, 0)); return { gross: r2(gross), taxes, net: r2(gross - taxes), detail: t.map((x) => ({ name: x.name, pct: x.pct, value: r2((gross * x.pct) / 100) })) }; }

/* ------------------------------ notificações de vencimento e limite ------------------------------ */
export async function notifications(now = new Date()) {
  const out: { kind: "VENCIMENTO" | "LIMITE_CONTRATO" | "LIMITE_GASTOS" | "LIMITE_PPI"; ref: string; message: string }[] = [];
  const days = Number(await getSetting("bill.expiryDays", "30")) || 30; const w = await warnPct();
  for (const c of await db.contract.findMany({ where: { status: "VIGENTE" } })) {
    if (c.validUntil) { const d = Math.ceil((c.validUntil.getTime() - now.getTime()) / 86_400_000); if (d <= days) out.push({ kind: "VENCIMENTO", ref: c.id, message: d < 0 ? `Contrato de ${c.provider} vencido há ${-d} dia(s).` : `Contrato de ${c.provider} vence em ${d} dia(s).` }); }
    const pv = (c.usedValue / (c.limitValue || 1)) * 100, pq = (c.usedQty / (c.limitQty || 1)) * 100; if (Math.max(pv, pq) >= w) out.push({ kind: "LIMITE_CONTRATO", ref: c.id, message: `Contrato de ${c.provider} com ${Math.round(Math.max(pv, pq))}% do limite.` });
  }
  for (const l of await db.spendLimit.findMany({ where: { year: now.getFullYear(), month: now.getMonth() + 1, status: "ATIVO" } })) { const tv = l.valueLimit + l.extraValue, tq = l.qtyLimit + l.extraQty; const p = Math.max(tv ? (l.usedValue / tv) * 100 : 0, tq ? (l.usedQty / tq) * 100 : 0); if (p >= w) out.push({ kind: "LIMITE_GASTOS", ref: l.id, message: `Limite de gastos da unidade em ${Math.round(p)}%.` }); }
  for (const p of await db.ppi.findMany({ where: { year: now.getFullYear(), month: now.getMonth() + 1, status: "ATIVO" } })) { const tq = p.qty + p.extraQty; if (tq && (p.usedQty / tq) * 100 >= w) out.push({ kind: "LIMITE_PPI", ref: p.id, message: `PPI ${p.destCity}/${p.procedureCode ?? p.agg} em ${Math.round((p.usedQty / tq) * 100)}%.` }); }
  return out;
}

/* ------------------------------ faturamento por competência ------------------------------ */
export type Line = { encounterId?: string; unit: string; unitId: string | null; professional: string; specialty: string; covenant: string; fundSource: string; provider: string; contractId: string | null; code: string; procName: string; qty: number; value: number; valueSigtap: number };
/** Linhas faturáveis da competência: produção do prontuário valorada pelo contrato da unidade (prestador/convênio por tipo de serviço). */
export async function billingLines(comp: string, unitIds?: string[]): Promise<Line[]> {
  const prod = (await collectProduction(comp)).filter((p) => !unitIds || (p.unitId && unitIds.includes(p.unitId)));
  const [procs, profs, svcs, contracts, items, encs] = await Promise.all([db.procedure.findMany(), db.professional.findMany({ include: { specialty: true } }), db.unitService.findMany(), db.contract.findMany(), db.contractItem.findMany(), db.encounter.findMany({ where: { id: { in: prod.map((p) => p.encounterId) } }, select: { id: true, professionalId: true } })]);
  return prod.map((p) => {
    const pr = procs.find((x) => x.code === p.code); const kind = pr?.kind === "EXAME" ? "EXAME" : "CONSULTA"; const svc = svcs.find((s) => s.unitId === p.unitId && s.kind === kind); const c = contracts.find((x) => x.id === svc?.contractId);
    const it = items.find((i) => i.contractId === c?.id && i.code === p.code); const pid = encs.find((e) => e.id === p.encounterId)?.professionalId; const spec = profs.find((x) => x.id === pid)?.specialty?.name ?? "—";
    return { encounterId: p.encounterId, unit: p.unitName, unitId: p.unitId, professional: p.professional, specialty: spec, covenant: svc?.covenant ?? c?.covenant ?? "Sem convênio", fundSource: c?.fundSource ?? "Recurso próprio", provider: c?.provider ?? "Rede própria", contractId: c?.id ?? null, code: p.code, procName: p.procName, qty: 1, value: it?.value ?? p.value, valueSigtap: p.value };
  });
}
export type Dim = "prestador" | "unidade" | "profissional" | "especialidade" | "convenio" | "fonte" | "procedimento";
export function totalsBy(lines: Line[], by: Dim) {
  const k = (l: Line) => ({ prestador: l.provider, unidade: l.unit, profissional: l.professional, especialidade: l.specialty, convenio: l.covenant, fonte: l.fundSource, procedimento: `${l.code} ${l.procName}` })[by];
  const m = new Map<string, { qty: number; value: number }>(); for (const l of lines) { const x = m.get(k(l)) ?? { qty: 0, value: 0 }; x.qty += l.qty; x.value += l.value; m.set(k(l), x); }
  return [...m].map(([key, x]) => ({ key, qty: x.qty, value: r2(x.value) })).sort((a, b) => a.key.localeCompare(b.key));
}
export const procedureSummary = (lines: Line[]) => totalsBy(lines, "procedimento");
export async function buildInvoice(o: { competence: string; contractId: string; by?: string }) {
  if (!validComp(o.competence)) return { ok: false as const, error: "Competência inválida (AAAA-MM)." };
  const c = await db.contract.findUnique({ where: { id: o.contractId } }); if (!c) return { ok: false as const, error: "Contrato inexistente." };
  const sys = (await billingLines(o.competence)).filter((l) => l.contractId === c.id);
  const used = (await db.contractUsage.findMany({ where: { contractId: c.id, competence: o.competence, performed: true } })).map((u): Line => ({ unit: u.unitId ?? "—", unitId: u.unitId, professional: u.professional ?? "—", specialty: u.specialty ?? "—", covenant: c.covenant ?? "Sem convênio", fundSource: c.fundSource ?? "—", provider: c.provider, contractId: c.id, code: u.code, procName: "", qty: u.qty, value: u.value + u.complement, valueSigtap: u.value }));
  const lines = [...sys, ...used]; if (!lines.length) return { ok: false as const, error: "Sem produção faturável para o contrato na competência." };
  const gross = r2(lines.reduce((s, l) => s + l.value, 0)); const t = await netOfTaxes(c.id, gross); const n = await db.billingInvoice.count({ where: { competence: o.competence } });
  const inv = await db.billingInvoice.create({ data: { number: `FT-${o.competence}-${String(n + 1).padStart(4, "0")}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`, competence: o.competence, contractId: c.id, kind: "PRESTADOR", gross, taxes: t.taxes, total: t.net, lines: JSON.stringify(lines) } });
  return { ok: true as const, invoice: inv };
}
/** Fatura com relatório analítico (linha a linha) e sintético (por procedimento). */
export async function invoiceReport(id: string) {
  const inv = await db.billingInvoice.findUnique({ where: { id }, include: { payments: true } }); if (!inv) return null; const lines = JSON.parse(inv.lines) as Line[]; const paid = r2(inv.payments.reduce((s, p) => s + p.amount, 0));
  const c = inv.contractId ? await db.contract.findUnique({ where: { id: inv.contractId } }) : null;
  return { invoice: inv, provider: c?.provider ?? null, analitico: lines, sintetico: totalsBy(lines, "procedimento"), porUnidade: totalsBy(lines, "unidade"), paid, balance: r2(inv.total - paid) };
}
export async function approveInvoice(id: string, by: string) { const i = await db.billingInvoice.findUnique({ where: { id } }); if (!i) return { ok: false as const, error: "Fatura inexistente." }; if (i.status !== "RASCUNHO") return { ok: false as const, error: "Somente faturas em rascunho podem ser aprovadas." }; return { ok: true as const, invoice: await db.billingInvoice.update({ where: { id }, data: { status: "APROVADA", approvedBy: by } }) }; }
/** Pagamentos (inclusive parciais) das faturas. */
export async function payInvoice(id: string, amount: number, note?: string) {
  const r = await invoiceReport(id); if (!r) return { ok: false as const, error: "Fatura inexistente." };
  if (r.invoice.status === "RASCUNHO") return { ok: false as const, error: "A fatura precisa ser aprovada antes do pagamento." };
  if (!(amount > 0)) return { ok: false as const, error: "Valor de pagamento inválido." }; if (amount > r.balance + 1e-9) return { ok: false as const, error: `Valor acima do saldo (${r.balance}).` };
  await db.invoicePayment.create({ data: { invoiceId: id, amount, note: note ?? null } }); const bal = r2(r.balance - amount);
  const up = await db.billingInvoice.update({ where: { id }, data: { status: bal <= 0 ? "PAGA" : "PARCIAL" } }); return { ok: true as const, status: up.status, balance: bal };
}
export function invoiceHtml(r: NonNullable<Awaited<ReturnType<typeof invoiceReport>>>) {
  const e = (s: unknown) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] as string));
  return `<h1>Fatura ${e(r.invoice.number)}</h1><p>Prestador: ${e(r.provider)} · Competência ${e(r.invoice.competence)} · Situação ${e(r.invoice.status)}${r.invoice.approvedBy ? ` · Aprovada por ${e(r.invoice.approvedBy)}` : ""}</p><table>${r.sintetico.map((s) => `<tr><td>${e(s.key)}</td><td>${s.qty}</td><td>${s.value.toFixed(2)}</td></tr>`).join("")}</table><p>Bruto ${r.invoice.gross.toFixed(2)} · Impostos ${r.invoice.taxes.toFixed(2)} · Líquido ${r.invoice.total.toFixed(2)}</p>`;
}
/** Importa o arquivo de processamento bruto do prestador (código;quantidade;valor SIGTAP;complementação) e totaliza por código. */
export async function importProviderFile(contractId: string, competence: string, text: string) {
  if (!validComp(competence)) return { ok: false as const, errors: ["Competência inválida."] };
  const errors: string[] = []; const rows: { code: string; qty: number; value: number; complement: number }[] = [];
  text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l, i) => { const [code, q, v, c] = l.split(";").map((x) => x.trim()); const qty = Number(q), value = Number(v), comp = Number(c ?? 0); if (!code || !Number.isInteger(qty) || qty < 1 || !Number.isFinite(value) || !Number.isFinite(comp)) errors.push(`Linha ${i + 1}: formato inválido.`); else rows.push({ code, qty, value, complement: comp }); });
  if (errors.length) return { ok: false as const, errors };
  await db.contractUsage.deleteMany({ where: { contractId, competence, source: "ARQUIVO" } });
  for (const r of rows) await db.contractUsage.create({ data: { contractId, competence, code: r.code, qty: r.qty, value: r2(r.value), complement: r2(r.complement), source: "ARQUIVO" } });
  return { ok: true as const, imported: rows.length };
}
export async function providerFileReport(contractId: string, competence: string) {
  const us = await db.contractUsage.findMany({ where: { contractId, competence, source: "ARQUIVO" } }); const m = new Map<string, { qty: number; sigtap: number; complement: number }>();
  for (const u of us) { const x = m.get(u.code) ?? { qty: 0, sigtap: 0, complement: 0 }; x.qty += u.qty; x.sigtap += u.value; x.complement += u.complement; m.set(u.code, x); }
  const rows = [...m].map(([code, x]) => ({ code, qty: x.qty, sigtap: r2(x.sigtap), complement: r2(x.complement), total: r2(x.sigtap + x.complement) })).sort((a, b) => a.code.localeCompare(b.code));
  return { rows, totalQty: rows.reduce((s, r) => s + r.qty, 0), totalSigtap: r2(rows.reduce((s, r) => s + r.sigtap, 0)), totalComplement: r2(rows.reduce((s, r) => s + r.complement, 0)) };
}

/* ------------------------------ unidades de origem: apuração, taxa, custos ------------------------------ */
/** Apuração por unidade de origem e prestador: atendimentos realizados × não realizados com valores. */
export async function originSettlement(comp: string) {
  const { from, to } = compRange(comp);
  const aps = await db.appointment.findMany({ where: { date: { gte: from, lt: to }, originUnitId: { not: null }, status: { in: ["ATENDIDO", "FALTOU"] } }, include: { agenda: true } });
  const [procs, units, svcs, contracts] = await Promise.all([db.procedure.findMany(), db.unit.findMany(), db.unitService.findMany({ where: { kind: "CONSULTA" } }), db.contract.findMany()]);
  const m = new Map<string, { origem: string; prestador: string; real: { qty: number; value: number }; nao: { qty: number; value: number } }>();
  for (const a of aps) { const pu = a.agenda?.unitId ?? a.unitId ?? ""; const prov = contracts.find((c) => c.id === svcs.find((s) => s.unitId === pu)?.contractId)?.provider ?? units.find((u) => u.id === pu)?.name ?? "—"; const origem = units.find((u) => u.id === a.originUnitId)?.name ?? "—"; const k = `${origem}|${prov}`; const x = m.get(k) ?? { origem, prestador: prov, real: { qty: 0, value: 0 }, nao: { qty: 0, value: 0 } }; const v = procs.find((p) => p.code === a.procedureCode)?.value ?? 0; const t = a.status === "ATENDIDO" ? x.real : x.nao; t.qty++; t.value += v; m.set(k, x); }
  return [...m.values()].map((x) => ({ ...x, real: { qty: x.real.qty, value: r2(x.real.value) }, nao: { qty: x.nao.qty, value: r2(x.nao.value) } })).sort((a, b) => a.origem.localeCompare(b.origem) || a.prestador.localeCompare(b.prestador));
}
export async function adminFee(comp: string, originUnitId: string) {
  const u = await db.unit.findUnique({ where: { id: originUnitId } }); if (!u) return null; const rows = (await originSettlement(comp)).filter((r) => r.origem === u.name); const total = r2(rows.reduce((s, r) => s + r.real.value, 0)); const pct = u.adminFeePct ?? 0;
  return { origem: u.name, pct, total, fee: r2((total * pct) / 100), totalWithFee: r2(total + (total * pct) / 100) };
}
/** Distribuição dos custos entre unidades de origem proporcionalmente à população. */
export async function distributeCosts(total: number, unitIds: string[]) {
  const us = await db.unit.findMany({ where: { id: { in: unitIds } } }); const cents = distributeByPopulation(Math.round(total * 100), us.map((u) => ({ unit: u.id, pop: u.population ?? 0 })));
  return cents.map((c) => ({ unitId: c.unit, unit: us.find((u) => u.id === c.unit)!.name, value: r2(c.qty / 100) }));
}

/* ------------------------------ consistência, inconformidades e e-SUS ------------------------------ */
export function validCns(c: string) {
  if (!/^\d{15}$/.test(c)) return false;
  if (/^[12]/.test(c)) { const pis = c.slice(0, 11); let sum = 0; for (let i = 0; i < 11; i++) sum += Number(pis[i]) * (15 - i); let dv = sum % 11 === 0 ? 0 : 11 - (sum % 11); let res: string; if (dv === 10) { sum += 2; dv = 11 - (sum % 11); res = `${pis}001${dv}`; } else res = `${pis}000${dv}`; return res === c; }
  if (/^[789]/.test(c)) { let sum = 0; for (let i = 0; i < 15; i++) sum += Number(c[i]) * (15 - i); return sum % 11 === 0; }
  return false;
}
const NON_BILLING = ["FARMACIA", "ALMOXARIFADO", "ADMIN"];
export type Issue = { encounterId: string; unit: string; professional: string; type: string; patient: string; patientId: string; fix: string };
/** Consistência pelos critérios do MS: sexo, idade, especialidade/CBO e classificação do serviço da unidade (regras de exemplo). */
export async function inconformityReport(comp: string, unitIds?: string[]): Promise<Issue[]> {
  const prod = (await collectProduction(comp)).filter((p) => !unitIds || (p.unitId && unitIds.includes(p.unitId)));
  const [procs, units, encs, profs] = await Promise.all([db.procedure.findMany(), db.unit.findMany(), db.encounter.findMany({ where: { id: { in: prod.map((p) => p.encounterId) } }, select: { id: true, professionalId: true } }), db.professional.findMany()]);
  const out: Issue[] = [];
  for (const p of prod) {
    const pr = procs.find((x) => x.code === p.code); const un = units.find((u) => u.id === p.unitId); const prof = profs.find((x) => x.id === encs.find((e) => e.id === p.encounterId)?.professionalId);
    const add = (type: string, fix: string) => out.push({ encounterId: p.encounterId, unit: p.unitName, professional: p.professional, type, patient: p.patient, patientId: p.patientId, fix });
    if (!p.cnsPatient) add("Paciente sem CNS", "Informar o CNS no cadastro do paciente"); else if (!validCns(p.cnsPatient)) add("CNS do paciente inválido", "Corrigir o CNS no cadastro do paciente");
    if (!p.cbo) add("Profissional sem CBO", "Informar o CBO no cadastro do profissional"); if (!p.cnes) add("Unidade sem CNES", "Informar o CNES da unidade");
    if (pr?.sex && pr.sex !== p.sex) add("Sexo incompatível com o procedimento", "Revisar o procedimento informado");
    if (pr && ((pr.minAge != null && p.age < pr.minAge) || (pr.maxAge != null && p.age > pr.maxAge))) add("Idade incompatível com o procedimento", "Revisar o procedimento informado");
    if (pr?.kind === "CONSULTA" && !prof?.specialtyId) add("Procedimento de consulta sem especialidade do profissional", "Vincular a especialidade ao profissional");
    if (un && NON_BILLING.includes(un.type)) add("Classificação do serviço da unidade não permite faturar", "Registrar o atendimento em unidade habilitada");
  }
  return out;
}
export function groupIssues(issues: Issue[], by: "unit" | "professional" | "type") { const m = new Map<string, number>(); for (const i of issues) m.set(i[by], (m.get(i[by]) ?? 0) + 1); return [...m].map(([key, total]) => ({ key, total })).sort((a, b) => b.total - a.total || a.key.localeCompare(b.key)); }
export async function fixPatientCns(patientId: string, cns: string) { if (!validCns(cns)) return { ok: false as const, error: "CNS inválido (dígito verificador não confere)." }; await db.patient.update({ where: { id: patientId }, data: { cns } }); return { ok: true as const }; }
/** Exportação do CDS em arquivos separados (uma competência pode ter vários), total ou parcial (desde a última exportação). Bloqueia se houver inconformidades. */
export async function exportCds(o: { comp: string; mode: "TOTAL" | "PARCIAL"; by?: string; unitIds?: string[]; ignoreIssues?: boolean; at?: Date }) {
  const issues = await inconformityReport(o.comp, o.unitIds); if (issues.length && !o.ignoreIssues) return { ok: false as const, error: `${issues.length} inconformidade(s) a corrigir antes da exportação.`, issues };
  let rows = (await collectProduction(o.comp)).filter((p) => !o.unitIds || (p.unitId && o.unitIds.includes(p.unitId)));
  if (o.mode === "PARCIAL") { const last = await db.exportLog.findFirst({ where: { kind: "CDS", competence: o.comp, scope: o.unitIds?.join(",") ?? null }, orderBy: { at: "desc" } }); if (last) rows = rows.filter((r) => r.date > last.at); }
  const seq = (await db.exportLog.count({ where: { kind: "CDS", competence: o.comp } })) + 1;
  const files = [{ name: `cds-atendimento-individual-${o.comp}-${seq}.xml`, content: buildCds(rows) }, { name: `cds-procedimentos-${o.comp}-${seq}.xml`, content: buildCds(rows).replace("fichasAtendimentoIndividual", "fichasProcedimentos") }];
  await db.exportLog.create({ data: { kind: "CDS", competence: o.comp, scope: o.unitIds?.join(",") ?? null, count: rows.length, by: o.by ?? null, at: o.at ?? new Date() } });
  return { ok: true as const, count: rows.length, files };
}
/** BPA de várias unidades (ou todas) em um único processo, respeitando a opção de faturar BPA por unidade e a seleção de procedimentos. */
export async function buildBpaMulti(o: { comp: string; tipo: "C" | "I"; unitIds?: string[]; codes?: string[] }) {
  const units = await db.unit.findMany({ where: o.unitIds ? { id: { in: o.unitIds } } : {} }); const skipped = units.filter((u) => !u.billsBpa).map((u) => u.name); const ok = new Set(units.filter((u) => u.billsBpa).map((u) => u.id));
  let rows: Prod[] = (await collectProduction(o.comp)).filter((p) => p.unitId && ok.has(p.unitId)); if (o.codes?.length) rows = rows.filter((p) => o.codes!.includes(p.code));
  const by = new Map<string, Prod[]>(); for (const r of rows) by.set(r.unitName, [...(by.get(r.unitName) ?? []), r]);
  return { files: [...by].map(([unit, rs]) => ({ unit, count: rs.length, content: buildBpa(rs, o.comp, o.tipo) })), skipped, total: rows.length };
}

/* ------------------------------ FPO ------------------------------ */
export async function saveFpo(o: { unitId: string; year: number; code: string; qty: number; value: number; complexity: "AB" | "MEDIA" }) {
  if (!(await db.procedure.findUnique({ where: { code: o.code } }))) return { ok: false as const, error: "Procedimento SIGTAP inexistente." }; if (o.qty < 0 || o.value < 0) return { ok: false as const, error: "Quantidade ou valor inválidos." };
  const ex = await db.fpoPlan.findFirst({ where: { unitId: o.unitId, year: o.year, code: o.code } });
  return { ok: true as const, fpo: ex ? await db.fpoPlan.update({ where: { id: ex.id }, data: { qty: o.qty, value: o.value, complexity: o.complexity } }) : await db.fpoPlan.create({ data: o }) };
}
/** FPO da unidade, com relação de procedimentos da atenção básica e média complexidade e comparação ao teto financeiro municipal (quando informado). */
export async function fpoView(unitId: string, year: number) {
  const rows = await db.fpoPlan.findMany({ where: { unitId, year }, orderBy: { code: "asc" } }); const sum = (c: string) => r2(rows.filter((r) => r.complexity === c).reduce((s, r) => s + r.value * r.qty, 0));
  const ceiling = Number(await getSetting(`bill.ceiling.${year}`, "0")); const total = r2(rows.reduce((s, r) => s + r.value * r.qty, 0));
  return { rows, ab: sum("AB"), media: sum("MEDIA"), total, ceiling: ceiling || null, withinCeiling: ceiling ? total <= ceiling : null };
}
export const listContracts = (status?: string) => db.contract.findMany({ where: status ? { status } : {}, orderBy: { provider: "asc" } });
export const compFmt = compOf; export const dateFmt = ymd;
