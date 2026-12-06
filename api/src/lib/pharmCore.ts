import { db } from "./db";
import { dispense, balance } from "./stock";

/**
 * Central de Medicamentos — gestão (onda 29): centros de custo, competências de estoque, classificação e fabricantes, custo, abastecimento e previsão,
 * requisições de compra e entre locais, kits, uso contínuo, declaração de comparecimento e relatórios da Portaria 344 (BMPO, RMNRA e livro de registro).
 */
type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });
const DAY = 86_400_000;
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const round2 = (n: number) => Math.round(n * 100) / 100;

/* ------------------------------ centros de custo ------------------------------ */
export async function createCostCenter(o: { code: string; name: string; unitId?: string }) {
  const code = o.code.trim().toUpperCase(); if (!/^[A-Z0-9.-]{2,20}$/.test(code)) return fail("Código inválido (2 a 20 letras, números, ponto ou hífen)."); if (!o.name.trim()) return fail("Informe o nome do centro de custo.");
  if (await db.costCenter.findUnique({ where: { code } })) return fail("Já existe um centro de custo com este código."); if (o.unitId && !(await db.unit.findUnique({ where: { id: o.unitId } }))) return fail("Unidade inexistente.");
  return { ok: true as const, costCenter: await db.costCenter.create({ data: { code, name: o.name.trim(), unitId: o.unitId ?? null } }) };
}
export async function setCostCenterActive(id: string, active: boolean) { const n = await db.costCenter.updateMany({ where: { id }, data: { active } }); return n.count ? { ok: true as const } : fail("Centro de custo inexistente."); }
/** Consumo por centro de custo nas movimentações de saída/transferência, em quantidade e valor (custo do lote). */
export async function costCenterReport(f: { from: Date; to: Date; unitId?: string }) {
  const ms = await db.stockMovement.findMany({ where: { costCenterId: { not: null }, type: { in: ["SAIDA", "TRANSFERENCIA"] }, at: { gte: dayStart(f.from), lt: new Date(dayStart(f.to).getTime() + DAY) }, ...(f.unitId ? { unitId: f.unitId } : {}) }, include: { lot: true, item: true } });
  const cc = new Map((await db.costCenter.findMany()).map((c) => [c.id, c])); const by = new Map<string, { code: string; name: string; qty: number; value: number; items: Map<string, number> }>();
  for (const m of ms) { const c = cc.get(m.costCenterId!); if (!c) continue; const e = by.get(c.id) ?? { code: c.code, name: c.name, qty: 0, value: 0, items: new Map() }; e.qty += m.qty; e.value += m.qty * (m.lot?.cost ?? 0); e.items.set(m.item.name, (e.items.get(m.item.name) ?? 0) + m.qty); by.set(c.id, e); }
  return [...by.values()].map((e) => ({ code: e.code, name: e.name, qty: e.qty, value: round2(e.value), items: [...e.items].map(([item, qty]) => ({ item, qty })) })).sort((a, b) => a.code.localeCompare(b.code));
}

/* ------------------------------ competências de estoque ------------------------------ */
const monthOf = (d: Date) => ymd(d).slice(0, 7);
export async function competenceStatus(month: string) { return (await db.stockCompetence.findUnique({ where: { month } }))?.status ?? "ABERTA"; }
/** Mensagem de bloqueio se a competência da data estiver fechada; null se livre. */
export async function competenceBlock(at = new Date()) { const m = monthOf(at); return (await competenceStatus(m)) === "FECHADA" ? `A competência ${m} de estoque está fechada: movimentações não são permitidas.` : null; }
export async function openCompetence(month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return fail("Competência inválida (AAAA-MM)."); await db.stockCompetence.upsert({ where: { month }, update: { status: "ABERTA", closedAt: null, closedBy: null }, create: { month, status: "ABERTA" } }); return { ok: true as const };
}
export async function closeCompetence(month: string, by: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return fail("Competência inválida (AAAA-MM)."); if (month > monthOf(new Date())) return fail("Não é possível fechar uma competência futura."); if ((await competenceStatus(month)) === "FECHADA") return fail("A competência já está fechada.");
  const lots = await db.stockLot.findMany(); const snapshot = { qty: lots.reduce((s, l) => s + l.qty, 0), value: round2(lots.reduce((s, l) => s + l.qty * l.cost, 0)), lots: lots.length };
  await db.stockCompetence.upsert({ where: { month }, update: { status: "FECHADA", closedAt: new Date(), closedBy: by, snapshot: JSON.stringify(snapshot) }, create: { month, status: "FECHADA", closedAt: new Date(), closedBy: by, snapshot: JSON.stringify(snapshot) } }); return { ok: true as const, snapshot };
}

/* ------------------------------ classificação, fabricantes e custo ------------------------------ */
export async function setClassification(itemId: string, o: { groupName?: string | null; activeIngredient?: string | null }) {
  if (!(await db.item.findUnique({ where: { id: itemId } }))) return fail("Item inexistente."); await db.item.update({ where: { id: itemId }, data: { groupName: o.groupName?.trim() || null, activeIngredient: o.activeIngredient?.trim() || null } }); return { ok: true as const };
}
export async function classification(f: { groupName?: string; activeIngredient?: string } = {}) {
  const items = await db.item.findMany({ where: { ...(f.groupName ? { groupName: f.groupName } : {}), ...(f.activeIngredient ? { activeIngredient: { contains: f.activeIngredient } } : {}) }, orderBy: { name: "asc" } });
  const groups = new Map<string, number>(); for (const i of items) groups.set(i.groupName ?? "Sem grupo", (groups.get(i.groupName ?? "Sem grupo") ?? 0) + 1); return { items, groups: [...groups].map(([group, n]) => ({ group, n })).sort((a, b) => a.group.localeCompare(b.group)) };
}
function validCnpj(raw: string) { const c = raw.replace(/\D/g, ""); if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false; const dv = (len: number) => { let s = 0, p = len - 7; for (let i = 0; i < len; i++) { s += Number(c[i]) * p--; if (p < 2) p = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; }; return dv(12) === Number(c[12]) && dv(13) === Number(c[13]); }
export async function createManufacturer(o: { name: string; cnpj?: string }) {
  if (!o.name.trim()) return fail("Informe o nome do fabricante."); if (o.cnpj && !validCnpj(o.cnpj)) return fail("CNPJ do fabricante inválido."); if (await db.manufacturer.findUnique({ where: { name: o.name.trim() } })) return fail("Já existe um fabricante com este nome.");
  return { ok: true as const, manufacturer: await db.manufacturer.create({ data: { name: o.name.trim(), cnpj: o.cnpj ? o.cnpj.replace(/\D/g, "") : null } }) };
}
export async function setItemManufacturer(itemId: string, manufacturerId: string | null) {
  if (!(await db.item.findUnique({ where: { id: itemId } }))) return fail("Item inexistente."); if (manufacturerId && !(await db.manufacturer.findUnique({ where: { id: manufacturerId } }))) return fail("Fabricante inexistente."); await db.item.update({ where: { id: itemId }, data: { manufacturerId } }); return { ok: true as const };
}
/** Custo unitário: MEDIO (ponderado pelo saldo dos lotes), COMPRA (média simples das entradas de compra) ou ULTIMA (entrada mais recente). */
export async function itemCost(itemId: string, method: "MEDIO" | "COMPRA" | "ULTIMA", unitId?: string) {
  if (!["MEDIO", "COMPRA", "ULTIMA"].includes(method)) return fail("Método de custo inválido."); if (!(await db.item.findUnique({ where: { id: itemId } }))) return fail("Item inexistente.");
  if (method === "MEDIO") { const lots = await db.stockLot.findMany({ where: { itemId, qty: { gt: 0 }, ...(unitId ? { unitId } : {}) } }); const q = lots.reduce((s, l) => s + l.qty, 0); return { ok: true as const, method, cost: q ? round2(lots.reduce((s, l) => s + l.qty * l.cost, 0) / q) : 0 }; }
  const ins = await db.stockMovement.findMany({ where: { itemId, type: "ENTRADA", lotId: { not: null }, ...(unitId ? { unitId } : {}) }, include: { lot: true }, orderBy: { at: "asc" } }); const withCost = ins.filter((m) => m.lot && m.lot.cost > 0);
  if (!withCost.length) return { ok: true as const, method, cost: 0 }; if (method === "ULTIMA") return { ok: true as const, method, cost: withCost[withCost.length - 1].lot!.cost }; return { ok: true as const, method, cost: round2(withCost.reduce((s, m) => s + m.lot!.cost, 0) / withCost.length) };
}

/* ------------------------------ estoque integrado ------------------------------ */
/** Saldo do item em cada local (almoxarifados e farmácias) e saldo individual de cada lote. */
export async function consolidatedBalance(itemId: string) {
  const lots = await db.stockLot.findMany({ where: { itemId, qty: { gt: 0 } }, include: { unit: true }, orderBy: [{ expiry: "asc" }] }); const by = new Map<string, { unit: string; type: string; qty: number }>();
  for (const l of lots) { const e = by.get(l.unitId) ?? { unit: l.unit.name, type: l.unit.type, qty: 0 }; e.qty += l.qty; by.set(l.unitId, e); }
  return { total: lots.reduce((s, l) => s + l.qty, 0), units: [...by.values()].sort((a, b) => a.unit.localeCompare(b.unit)), lots: lots.map((l) => ({ lotId: l.id, lot: l.lot, unit: l.unit.name, expiry: ymd(l.expiry), qty: l.qty, blocked: l.blocked, expired: l.expiry.getTime() <= Date.now() })) };
}

/* ------------------------------ abastecimento e previsão ------------------------------ */
async function consumption(itemId: string, unitId: string, days: number, now: Date) { const a = await db.stockMovement.aggregate({ where: { itemId, unitId, type: "SAIDA", at: { gte: new Date(now.getTime() - days * DAY), lte: now } }, _sum: { qty: true } }); return (a._sum.qty ?? 0) / days; }
/** Abastecimento dos pontos de distribuição: consumo, saldo e quantos dias o estoque suporta. */
export async function supplyReport(f: { unitId?: string; days?: number; now?: Date } = {}) {
  const days = f.days ?? 30, now = f.now ?? new Date(); if (!Number.isInteger(days) || days < 1 || days > 365) return fail("Período inválido (1 a 365 dias).");
  const lots = await db.stockLot.findMany({ where: { blocked: false, expiry: { gt: now }, ...(f.unitId ? { unitId: f.unitId } : {}) }, include: { item: true, unit: true } }); const key = new Map<string, { itemId: string; unitId: string; item: string; unit: string; balance: number }>();
  for (const l of lots) { const k = `${l.itemId}|${l.unitId}`; const e = key.get(k) ?? { itemId: l.itemId, unitId: l.unitId, item: l.item.name, unit: l.unit.name, balance: 0 }; e.balance += l.qty; key.set(k, e); }
  const rows = []; for (const e of key.values()) { const daily = await consumption(e.itemId, e.unitId, days, now); rows.push({ ...e, consumption: round2(daily * days), daily: round2(daily), coverageDays: daily > 0 ? Math.floor(e.balance / daily) : null }); }
  return { ok: true as const, days, rows: rows.sort((a, b) => (a.coverageDays ?? 1e9) - (b.coverageDays ?? 1e9) || a.item.localeCompare(b.item)) };
}
/** Previsão para um item/local: cobertura, data estimada de esgotamento e entregas previstas em pedidos pendentes. */
export async function stockForecast(itemId: string, unitId: string, o: { days?: number; now?: Date } = {}) {
  const now = o.now ?? new Date(); const bal = await balance(itemId, unitId); const daily = await consumption(itemId, unitId, o.days ?? 30, now);
  const pending = await db.purchaseLine.findMany({ where: { itemId, request: { unitId, status: { in: ["ABERTA", "ENVIADA"] } } }, include: { request: true } });
  return { balance: bal, daily: round2(daily), coverageDays: daily > 0 ? Math.floor(bal / daily) : null, depletionDate: daily > 0 ? ymd(new Date(now.getTime() + Math.floor(bal / daily) * DAY)) : null, pending: pending.map((l) => ({ number: l.request.number, qty: l.qty - l.receivedQty, expectedDate: l.request.expectedDate ? ymd(l.request.expectedDate) : null })).filter((p) => p.qty > 0) };
}

/* ------------------------------ requisição de compra ------------------------------ */
const nextNo = async (prefix: string, count: () => Promise<number>) => `${prefix}-${String((await count()) + 1).padStart(6, "0")}`;
/** Sugestão de compra: itens abaixo do mínimo no local, repondo até o dobro do mínimo. */
export async function suggestPurchase(unitId: string) {
  const items = await db.item.findMany(); const out = []; for (const i of items) { const bal = await balance(i.id, unitId); if (bal <= i.minStock && (await db.stockLot.count({ where: { itemId: i.id, unitId } }))) out.push({ itemId: i.id, item: i.name, balance: bal, min: i.minStock, qty: Math.max(1, i.minStock * 2 - bal) }); } return out;
}
export async function createPurchaseRequest(o: { unitId: string; lines?: { itemId: string; qty: number; note?: string }[]; auto?: boolean; expectedDate?: Date; note?: string; by?: string }) {
  if (!(await db.unit.findUnique({ where: { id: o.unitId } }))) return fail("Unidade inexistente."); const lines = o.auto ? (await suggestPurchase(o.unitId)).map((s) => ({ itemId: s.itemId, qty: s.qty })) : o.lines ?? []; if (!lines.length) return fail("Nenhum item para a requisição de compra.");
  for (const l of lines) { if (!Number.isInteger(l.qty) || l.qty < 1) return fail("Quantidade inválida."); if (!(await db.item.findUnique({ where: { id: l.itemId } }))) return fail("Item inexistente."); } if (new Set(lines.map((l) => l.itemId)).size !== lines.length) return fail("Há itens repetidos na requisição.");
  const number = await nextNo("RC", () => db.purchaseRequest.count()); const r = await db.purchaseRequest.create({ data: { number, unitId: o.unitId, note: o.note ?? null, expectedDate: o.expectedDate ?? null, createdBy: o.by ?? null, lines: { create: lines.map((l) => ({ itemId: l.itemId, qty: l.qty, note: "note" in l ? (l as { note?: string }).note ?? null : null })) } }, include: { lines: true } }); return { ok: true as const, request: r };
}
export async function setPurchaseStatus(id: string, status: "ENVIADA" | "CANCELADA") {
  const r = await db.purchaseRequest.findUnique({ where: { id } }); if (!r) return fail("Requisição inexistente."); if (["RECEBIDA", "CANCELADA"].includes(r.status)) return fail(`Requisição já ${r.status.toLowerCase()}.`); await db.purchaseRequest.update({ where: { id }, data: { status } }); return { ok: true as const };
}
/** Importa os itens do pedido de compra (linhas "item;lote;validade;quantidade;custo") como entradas de estoque no local da requisição. */
export async function importPurchaseOrder(requestId: string, csv: string, by: string, period?: { from?: Date; to?: Date }) {
  const r = await db.purchaseRequest.findUnique({ where: { id: requestId }, include: { lines: true } }); if (!r) return fail("Requisição inexistente."); if (["RECEBIDA", "CANCELADA"].includes(r.status)) return fail(`Requisição já ${r.status.toLowerCase()}.`);
  const blockMsg = await competenceBlock(); if (blockMsg) return fail(blockMsg); if (period?.from && period?.to && period.to.getTime() < period.from.getTime()) return fail("Período de importação inválido: a data final é anterior à inicial."); const all = csv.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).map((x) => x.split(";").map((c) => c.trim())); if (!all.length) return fail("Arquivo sem linhas para importar.");
  const inPeriod = (r: string[]) => { if (!r[5] || (!period?.from && !period?.to)) return true; const d = new Date(`${r[5]}T12:00:00`); if (Number.isNaN(d.getTime())) return true; return (!period?.from || d >= period.from) && (!period?.to || d <= new Date(period.to.getTime() + 86_399_000)); }; const rows = all.filter(inPeriod); const ignored = all.length - rows.length; if (!rows.length) return fail("Nenhuma linha dentro do período de importação informado.");
  const items = await db.item.findMany(); const parsed = []; for (let i = 0; i < rows.length; i++) { const [name, lot, exp, q, c] = rows[i]; const it = items.find((x) => x.name.toLowerCase() === (name ?? "").toLowerCase()); const line = it && r.lines.find((l) => l.itemId === it.id); const qty = Number(q), cost = Number((c ?? "0").replace(",", ".")), expiry = new Date(`${exp}T12:00:00`);
    if (!it) return fail(`Linha ${i + 1}: item "${name}" não cadastrado.`); if (!line) return fail(`Linha ${i + 1}: o item ${it.name} não consta na requisição ${r.number}.`); if (!lot) return fail(`Linha ${i + 1}: informe o lote.`); if (Number.isNaN(expiry.getTime())) return fail(`Linha ${i + 1}: validade inválida.`); if (!Number.isInteger(qty) || qty < 1) return fail(`Linha ${i + 1}: quantidade inválida.`); if (!(cost >= 0)) return fail(`Linha ${i + 1}: custo inválido.`);
    parsed.push({ it, line, lot, expiry, qty, cost }); }
  for (const p of parsed) { const l = await db.stockLot.create({ data: { itemId: p.it.id, unitId: r.unitId, lot: p.lot, expiry: p.expiry, qty: p.qty, cost: p.cost } }); await db.stockMovement.create({ data: { type: "ENTRADA", itemId: p.it.id, lotId: l.id, unitId: r.unitId, qty: p.qty, reason: `Compra ${r.number}`, userName: by } }); await db.purchaseLine.update({ where: { id: p.line.id }, data: { receivedQty: { increment: p.qty } } }); }
  const after = await db.purchaseLine.findMany({ where: { requestId } }); const done = after.every((l) => l.receivedQty >= l.qty); await db.purchaseRequest.update({ where: { id: requestId }, data: { status: done ? "RECEBIDA" : "ENVIADA" } }); return { ok: true as const, imported: parsed.length, ignored, status: done ? "RECEBIDA" : "ENVIADA" };
}

/* ------------------------------ requisição entre locais ------------------------------ */
export async function createRequisition(o: { fromUnitId: string; toUnitId: string; lines: { itemId: string; qty: number; note?: string }[]; costCenterId?: string; by?: string }) {
  if (o.fromUnitId === o.toUnitId) return fail("O local solicitante e o de estoque devem ser diferentes."); for (const u of [o.fromUnitId, o.toUnitId]) if (!(await db.unit.findUnique({ where: { id: u } }))) return fail("Unidade inexistente."); if (!o.lines.length) return fail("Informe ao menos um item.");
  if (o.costCenterId && !(await db.costCenter.findUnique({ where: { id: o.costCenterId } }))) return fail("Centro de custo inexistente."); for (const l of o.lines) { if (!Number.isInteger(l.qty) || l.qty < 1) return fail("Quantidade inválida."); if (!(await db.item.findUnique({ where: { id: l.itemId } }))) return fail("Item inexistente."); }
  const number = await nextNo("RQ", () => db.stockRequisition.count()); const r = await db.stockRequisition.create({ data: { number, fromUnitId: o.fromUnitId, toUnitId: o.toUnitId, costCenterId: o.costCenterId ?? null, createdBy: o.by ?? null, lines: { create: o.lines.map((l) => ({ itemId: l.itemId, qty: l.qty, note: l.note?.trim() || null })) } } }); return { ok: true as const, requisition: r };
}
/** Visão para verificação e atendimento: saldo no local destino, previsão de entregas pendentes e observações do pedido. */
export async function requisitionView(id: string) {
  const r = await db.stockRequisition.findUnique({ where: { id }, include: { lines: true } }); if (!r) return null; const items = new Map((await db.item.findMany({ where: { id: { in: r.lines.map((l) => l.itemId) } } })).map((i) => [i.id, i])); const units = new Map((await db.unit.findMany({ where: { id: { in: [r.fromUnitId, r.toUnitId] } } })).map((u) => [u.id, u.name]));
  const lines = []; for (const l of r.lines) { const f = await stockForecast(l.itemId, r.toUnitId); lines.push({ lineId: l.id, item: items.get(l.itemId)?.name ?? "—", qty: l.qty, servedQty: l.servedQty, note: l.note, destBalance: f.balance, pending: f.pending, enough: f.balance >= l.qty - l.servedQty }); }
  return { id: r.id, number: r.number, status: r.status, from: units.get(r.fromUnitId) ?? "—", to: units.get(r.toUnitId) ?? "—", createdAt: r.createdAt, servedAt: r.servedAt, lines };
}
/** Atende a requisição transferindo os lotes (FEFO) do local de estoque para o solicitante. Itens sem saldo ficam pendentes. */
export async function serveRequisition(id: string, by: string) {
  const r = await db.stockRequisition.findUnique({ where: { id }, include: { lines: true } }); if (!r) return fail("Requisição inexistente."); if (["ATENDIDA", "CANCELADA"].includes(r.status)) return fail(`Requisição já ${r.status.toLowerCase()}.`); const blockMsg = await competenceBlock(); if (blockMsg) return fail(blockMsg);
  for (const l of r.lines) {
    let left = l.qty - l.servedQty; const lots = await db.stockLot.findMany({ where: { itemId: l.itemId, unitId: r.toUnitId, blocked: false, qty: { gt: 0 }, expiry: { gt: new Date() } }, orderBy: { expiry: "asc" } });
    for (const lot of lots) { if (left <= 0) break; const take = Math.min(lot.qty, left); await db.stockLot.update({ where: { id: lot.id }, data: { qty: { decrement: take } } }); const dest = await db.stockLot.findFirst({ where: { itemId: l.itemId, unitId: r.fromUnitId, lot: lot.lot } }); if (dest) await db.stockLot.update({ where: { id: dest.id }, data: { qty: { increment: take } } }); else await db.stockLot.create({ data: { itemId: l.itemId, unitId: r.fromUnitId, lot: lot.lot, expiry: lot.expiry, qty: take, cost: lot.cost } }); await db.stockMovement.create({ data: { type: "TRANSFERENCIA", itemId: l.itemId, lotId: lot.id, unitId: r.toUnitId, toUnitId: r.fromUnitId, qty: take, costCenterId: r.costCenterId, requisitionId: r.id, reason: `Requisição ${r.number}`, userName: by } }); left -= take; }
    await db.requisitionLine.update({ where: { id: l.id }, data: { servedQty: l.qty - left } });
  }
  const after = await db.requisitionLine.findMany({ where: { requisitionId: id } }); const all = after.every((l) => l.servedQty >= l.qty), none = after.every((l) => l.servedQty === 0); const status = all ? "ATENDIDA" : none ? "PENDENTE" : "PARCIAL";
  await db.stockRequisition.update({ where: { id }, data: { status, servedAt: all ? new Date() : null, servedBy: all ? by : null } }); return { ok: true as const, status };
}
/** Dados dos comprovantes: de Solicitação de Material (ao pedir) e de Requisição de Materiais (após o atendimento). */
export async function requisitionVoucher(id: string, kind: "SOLICITACAO" | "REQUISICAO") {
  const v = await requisitionView(id); if (!v) return null; return { title: kind === "SOLICITACAO" ? "Comprovante de Solicitação de Material" : "Comprovante de Requisição de Materiais", ...v, lines: kind === "SOLICITACAO" ? v.lines.map((l) => ({ item: l.item, qty: l.qty, note: l.note })) : v.lines.map((l) => ({ item: l.item, qty: l.servedQty, note: l.note })) };
}

/* ------------------------------ kits ------------------------------ */
export async function createKit(name: string, lines: { itemId: string; qty: number }[]) {
  if (!name.trim()) return fail("Informe o nome do kit."); if (!lines.length) return fail("O kit precisa de ao menos um item."); if (await db.kit.findUnique({ where: { name: name.trim() } })) return fail("Já existe um kit com este nome.");
  for (const l of lines) { if (!Number.isInteger(l.qty) || l.qty < 1) return fail("Quantidade inválida no kit."); if (!(await db.item.findUnique({ where: { id: l.itemId } }))) return fail("Item inexistente no kit."); } if (new Set(lines.map((l) => l.itemId)).size !== lines.length) return fail("Há itens repetidos no kit.");
  return { ok: true as const, kit: await db.kit.create({ data: { name: name.trim(), lines: { create: lines } } }) };
}
/** Entrega o kit ao paciente: baixa todos os itens ou nenhum. */
export async function dispenseKit(o: { kitId: string; patientId: string; unitId: string; userName: string }) {
  const kit = await db.kit.findUnique({ where: { id: o.kitId }, include: { lines: true } }); if (!kit || !kit.active) return fail("Kit inexistente ou inativo."); if (!(await db.patient.findUnique({ where: { id: o.patientId } }))) return fail("Paciente não encontrado.");
  const items = new Map((await db.item.findMany({ where: { id: { in: kit.lines.map((l) => l.itemId) } } })).map((i) => [i.id, i])); for (const l of kit.lines) { const bal = await balance(l.itemId, o.unitId); if (bal < l.qty) return fail(`Saldo insuficiente de ${items.get(l.itemId)?.name} para o kit (disponível ${bal}, necessário ${l.qty}).`); if (items.get(l.itemId)?.controlled) return fail(`${items.get(l.itemId)?.name} é de controle especial e não pode compor kit sem receita.`); }
  for (const l of kit.lines) { const r = await dispense({ itemId: l.itemId, unitId: o.unitId, qty: l.qty, patientId: o.patientId, userName: o.userName }); if (!r.ok) return fail(r.message); await db.stockMovement.updateMany({ where: { itemId: l.itemId, patientId: o.patientId, unitId: o.unitId, reason: null, at: { gte: new Date(Date.now() - 60_000) } }, data: { reason: `Kit ${kit.name}` } }); }
  return { ok: true as const, items: kit.lines.length };
}

/* ------------------------------ uso contínuo e declaração de comparecimento ------------------------------ */
export async function setDailyDose(patientId: string, itemId: string, dailyQty: number) {
  if (!(await db.patient.findUnique({ where: { id: patientId } }))) return fail("Paciente não encontrado."); if (!(await db.item.findUnique({ where: { id: itemId } }))) return fail("Item inexistente."); if (!(dailyQty > 0) || dailyQty > 1000) return fail("Consumo diário inválido.");
  await db.dailyDose.upsert({ where: { patientId_itemId: { patientId, itemId } }, update: { dailyQty }, create: { patientId, itemId, dailyQty } }); return { ok: true as const };
}
/** Até quando a última dispensação cobre o consumo diário informado do paciente. */
export async function supplyCoverage(patientId: string, itemId: string) {
  const d = await db.dailyDose.findUnique({ where: { patientId_itemId: { patientId, itemId } } }); if (!d) return null; const last = await db.stockMovement.findMany({ where: { patientId, itemId, type: "SAIDA" }, orderBy: { at: "desc" }, take: 20 }); if (!last.length) return { dailyQty: d.dailyQty, lastAt: null as Date | null, coveredUntil: null as string | null, daysCovered: 0 };
  const day = dayStart(last[0].at).getTime(); const qty = last.filter((m) => dayStart(m.at).getTime() === day).reduce((s, m) => s + m.qty, 0); const daysCovered = Math.floor(qty / d.dailyQty); return { dailyQty: d.dailyQty, lastAt: last[0].at, coveredUntil: ymd(new Date(day + daysCovered * DAY)), daysCovered };
}
export async function earlyDispenseWarning(patientId: string, itemId: string, at = new Date()) { const c = await supplyCoverage(patientId, itemId); if (!c?.coveredUntil) return null; return ymd(at) < c.coveredUntil ? `Dispensação antecipada: a última entrega cobre o consumo diário até ${c.coveredUntil.split("-").reverse().join("/")}.` : null; }
/** Declaração de comparecimento: medicamentos retirados pelo paciente no dia. */
export async function pickupDeclaration(o: { patientId: string; date?: Date; unitId?: string }) {
  const p = await db.patient.findUnique({ where: { id: o.patientId } }); if (!p) return fail("Paciente não encontrado."); const d = dayStart(o.date ?? new Date());
  const ms = await db.stockMovement.findMany({ where: { patientId: o.patientId, type: "SAIDA", at: { gte: d, lt: new Date(d.getTime() + DAY) }, ...(o.unitId ? { unitId: o.unitId } : {}) }, include: { item: true }, orderBy: { at: "asc" } }); if (!ms.length) return fail("Não há retirada de medicamentos do paciente na data informada.");
  const unit = await db.unit.findUnique({ where: { id: ms[0].unitId } }); return { ok: true as const, patient: p.name, cns: p.cns, unit: unit?.name ?? "—", date: ymd(d), from: ms[0].at, to: ms[ms.length - 1].at, items: ms.map((m) => ({ item: m.item.name, qty: m.qty })) };
}

/* ------------------------------ Portaria 344: BMPO, RMNRA e livro de registro ------------------------------ */
type Mv = { type: string; qty: number; unitId: string; toUnitId: string | null };
const delta = (m: Mv, unitId?: string) => { if (m.type === "ENTRADA" || m.type === "DEVOLUCAO") return !unitId || m.unitId === unitId ? m.qty : 0; if (m.type === "SAIDA" || m.type === "AJUSTE") return !unitId || m.unitId === unitId ? -m.qty : 0; if (m.type === "TRANSFERENCIA") return unitId ? (m.unitId === unitId ? -m.qty : m.toUnitId === unitId ? m.qty : 0) : 0; return 0; };
async function anchoredBalances(itemId: string, from: Date, to: Date, unitId?: string) {
  const lots = await db.stockLot.aggregate({ where: { itemId, ...(unitId ? { unitId } : {}) }, _sum: { qty: true } }); const current = lots._sum.qty ?? 0; const end = new Date(to.getTime() + DAY - 1);
  const ms = await db.stockMovement.findMany({ where: { itemId, at: { gt: from }, ...(unitId ? { OR: [{ unitId }, { toUnitId: unitId }] } : {}) }, orderBy: { at: "asc" } }); const after = ms.filter((m) => m.at > end).reduce((s, m) => s + delta(m, unitId), 0); const inPeriod = ms.filter((m) => m.at >= from && m.at <= end);
  const finalBal = current - after; const net = inPeriod.reduce((s, m) => s + delta(m, unitId), 0); return { initial: finalBal - net, final: finalBal, inPeriod };
}
export function period344(kind: "TRIMESTRAL" | "ANUAL", year: number, quarter?: number) {
  if (kind === "ANUAL") return { from: new Date(year, 0, 1), to: new Date(year, 11, 31) }; if (!quarter || quarter < 1 || quarter > 4) throw new Error("Trimestre inválido (1 a 4)."); return { from: new Date(year, (quarter - 1) * 3, 1), to: new Date(year, quarter * 3, 0) };
}
/** BMPO: por substância controlada, saldo inicial, entradas, saídas, perdas/ajustes e saldo final do período (trimestral ou anual). */
export async function bmpo(f: { from: Date; to: Date; unitId?: string }) {
  const items = await db.item.findMany({ where: { controlled: true }, orderBy: { name: "asc" } }); const rows = [];
  for (const i of items) { const b = await anchoredBalances(i.id, dayStart(f.from), dayStart(f.to), f.unitId); const sum = (types: string[]) => b.inPeriod.filter((m) => types.includes(m.type)).reduce((s, m) => s + Math.abs(delta(m, f.unitId)), 0); rows.push({ item: i.name, list: i.list344 ?? "—", initial: b.initial, entries: sum(["ENTRADA", "DEVOLUCAO"]) + (f.unitId ? b.inPeriod.filter((m) => m.type === "TRANSFERENCIA" && m.toUnitId === f.unitId).reduce((s, m) => s + m.qty, 0) : 0), outputs: sum(["SAIDA"]) + (f.unitId ? b.inPeriod.filter((m) => m.type === "TRANSFERENCIA" && m.unitId === f.unitId).reduce((s, m) => s + m.qty, 0) : 0), losses: sum(["AJUSTE"]), final: b.final }); }
  return rows;
}
/** RMNRA: dispensações de substâncias das listas A (A1, A2, A3) no mês, com notificação de receita e paciente. */
export async function rmnra(month: string, unitId?: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return fail("Competência inválida (AAAA-MM)."); const [y, m] = month.split("-").map(Number); const from = new Date(y, m - 1, 1), to = new Date(y, m, 1);
  const ms = await db.stockMovement.findMany({ where: { type: "SAIDA", at: { gte: from, lt: to }, item: { list344: { startsWith: "A" } }, ...(unitId ? { unitId } : {}) }, include: { item: true, patient: true }, orderBy: { at: "asc" } });
  const rows = ms.map((x) => ({ date: ymd(x.at), notification: x.prescriptionNumber ?? "—", patient: x.patient?.name ?? "—", item: x.item.name, list: x.item.list344!, qty: x.qty })); const totals = new Map<string, number>(); for (const r of rows) totals.set(r.item, (totals.get(r.item) ?? 0) + r.qty); return { ok: true as const, month, rows, totals: [...totals].map(([item, qty]) => ({ item, qty })) };
}
/** Livro de registro específico: lançamentos cronológicos (entradas e prescrições) com saldo corrente. */
export async function livroRegistro(itemId: string, f: { from: Date; to: Date; unitId?: string }) {
  const item = await db.item.findUnique({ where: { id: itemId } }); if (!item) return fail("Item inexistente."); if (!item.controlled) return fail("O livro de registro é gerado apenas para medicamentos de controle especial.");
  const b = await anchoredBalances(itemId, dayStart(f.from), dayStart(f.to), f.unitId); const pats = new Map((await db.patient.findMany({ where: { id: { in: b.inPeriod.map((m) => m.patientId ?? "") } } })).map((p) => [p.id, p.name])); let run = b.initial; const entries = [];
  for (const m of b.inPeriod) { const d = delta(m, f.unitId); if (!d) continue; run += d; entries.push({ date: ymd(m.at), kind: m.type, document: m.prescriptionNumber ?? m.reason ?? "—", patient: m.patientId ? pats.get(m.patientId) ?? "—" : "—", entry: d > 0 ? d : 0, output: d < 0 ? -d : 0, balance: run }); }
  return { ok: true as const, item: item.name, list: item.list344, initial: b.initial, entries, final: b.final };
}
