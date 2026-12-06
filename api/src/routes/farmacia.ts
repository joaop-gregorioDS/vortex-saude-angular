import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { dispense } from "../lib/stock";
import * as ph from "../lib/pharmCore";
import { guard, requireRoles, PHARMACY_MANAGERS } from "../auth";

const day = (v: string) => new Date(`${v}T12:00:00`);
const mgr = requireRoles(PHARMACY_MANAGERS);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Competência inválida (AAAA-MM).");

/** Central de Medicamentos: estoque, dispensação FEFO, requisições, compras, competências, centros de custo e relatórios da Portaria 344. */
export async function farmaciaRoutes(app: FastifyInstance) {
  app.addHook("preHandler", guard("farmacia"));

  app.get("/overview", async () => {
    const lots = await db.stockLot.findMany({ where: { qty: { gt: 0 } }, include: { item: true, unit: true }, orderBy: { expiry: "asc" } }); const now = Date.now();
    const soon = lots.filter((l) => l.expiry.getTime() > now && l.expiry.getTime() < now + 60 * 86_400_000), expired = lots.filter((l) => l.expiry.getTime() <= now);
    const by = new Map<string, { item: string; itemId: string; unit: string; unitId: string; qty: number; min: number }>(); for (const l of lots) if (!l.blocked && l.expiry.getTime() > now) { const k = l.itemId + l.unitId; const e = by.get(k) ?? { item: l.item.name, itemId: l.itemId, unit: l.unit.name, unitId: l.unitId, qty: 0, min: l.item.minStock }; e.qty += l.qty; by.set(k, e); }
    const low = [...by.values()].filter((e) => e.qty <= e.min);
    return { items: await db.item.count(), lots: lots.length, soon: soon.slice(0, 15).map((l) => ({ id: l.id, item: l.item.name, unit: l.unit.name, lot: l.lot, expiry: l.expiry, qty: l.qty })), soonCount: soon.length, expiredCount: expired.length, low: low.slice(0, 20), lowCount: low.length };
  });
  app.get("/items", async () => db.item.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, kind: true, groupName: true, activeIngredient: true, controlled: true, list344: true, minStock: true } }));
  app.get("/lots", async (req) => { const q = z.object({ unitId: z.string().optional(), itemId: z.string().optional() }).parse(req.query); const ls = await db.stockLot.findMany({ where: { qty: { gt: 0 }, ...(q.unitId ? { unitId: q.unitId } : {}), ...(q.itemId ? { itemId: q.itemId } : {}) }, include: { item: true, unit: true }, orderBy: [{ expiry: "asc" }], take: 200 }); return ls.map((l) => ({ id: l.id, item: l.item.name, itemId: l.itemId, unit: l.unit.name, unitId: l.unitId, lot: l.lot, expiry: l.expiry, qty: l.qty, cost: l.cost, blocked: l.blocked })); });

  app.post("/dispense", async (req, reply) => {
    const b = z.object({ itemId: z.string(), unitId: z.string(), qty: z.number().int().min(1), patientId: z.string().nullish(), prescriptionNumber: z.string().nullish(), costCenterId: z.string().nullish() }).parse(req.body);
    const item = await db.item.findUnique({ where: { id: b.itemId } }); if (item?.controlled && !b.prescriptionNumber) return reply.code(422).send({ error: "Medicamento controlado (Portaria 344): informe o número da receita." });
    const r = await dispense({ ...b, userName: req.user.name }); if (!r.ok) return reply.code(422).send({ error: r.message }); await audit({ user: req.user, entity: "StockMovement", action: "INSERT", after: { evento: "Dispensação", item: item?.name, qty: b.qty } }); return { message: r.message, warn: r.warn ?? null };
  });
  app.post("/entries", { preHandler: mgr }, async (req, reply) => {
    const b = z.object({ itemId: z.string(), unitId: z.string(), lot: z.string().min(1), expiry: z.string(), qty: z.number().int().min(1), cost: z.number().min(0).default(0), origin: z.string().optional() }).parse(req.body);
    const blocked = await ph.competenceBlock(); if (blocked) return reply.code(422).send({ error: blocked }); const exp = day(b.expiry); if (Number.isNaN(exp.getTime())) return reply.code(422).send({ error: "Validade inválida." });
    const lot = await db.stockLot.create({ data: { itemId: b.itemId, unitId: b.unitId, lot: b.lot, expiry: exp, qty: b.qty, cost: b.cost } }); await db.stockMovement.create({ data: { type: "ENTRADA", itemId: b.itemId, lotId: lot.id, unitId: b.unitId, qty: b.qty, reason: b.origin || "Compra", userName: req.user.name } }); await audit({ user: req.user, entity: "StockLot", entityId: lot.id, action: "INSERT", after: lot }); return reply.code(201).send(lot);
  });

  // centros de custo e competências
  app.get("/cost-centers", async () => db.costCenter.findMany({ orderBy: { code: "asc" } }));
  app.post("/cost-centers", { preHandler: mgr }, async (req, reply) => { const b = z.object({ code: z.string(), name: z.string(), unitId: z.string().optional() }).parse(req.body); const r = await ph.createCostCenter(b); return r.ok ? reply.code(201).send(r.costCenter) : reply.code(422).send({ error: r.error }); });
  app.get("/cost-centers/report", async (req) => { const q = z.object({ from: z.string().optional(), to: z.string().optional(), unitId: z.string().optional() }).parse(req.query); return ph.costCenterReport({ from: q.from ? day(q.from) : new Date(Date.now() - 30 * 86_400_000), to: q.to ? day(q.to) : new Date(), unitId: q.unitId }); });
  app.get("/competences", async () => db.stockCompetence.findMany({ orderBy: { month: "desc" }, take: 12 }));
  app.post("/competences/close", { preHandler: mgr }, async (req, reply) => { const b = z.object({ month }).parse(req.body); const r = await ph.closeCompetence(b.month, req.user.name); return r.ok ? r : reply.code(422).send({ error: r.error }); });
  app.post("/competences/open", { preHandler: mgr }, async (req, reply) => { const b = z.object({ month }).parse(req.body); const r = await ph.openCompetence(b.month); return r.ok ? r : reply.code(422).send({ error: r.error }); });

  // requisições entre locais
  app.get("/requisitions", async () => { const rs = await db.stockRequisition.findMany({ orderBy: { createdAt: "desc" }, take: 40, include: { lines: true } }); const un = new Map((await db.unit.findMany()).map((u) => [u.id, u.name])); return rs.map((r) => ({ id: r.id, number: r.number, from: un.get(r.fromUnitId), to: un.get(r.toUnitId), status: r.status, lines: r.lines.length, createdAt: r.createdAt })); });
  app.post("/requisitions", async (req, reply) => { const b = z.object({ fromUnitId: z.string(), toUnitId: z.string(), costCenterId: z.string().optional(), lines: z.array(z.object({ itemId: z.string(), qty: z.number().int(), note: z.string().optional() })).min(1) }).parse(req.body); const r = await ph.createRequisition({ ...b, by: req.user.name }); return r.ok ? reply.code(201).send(r.requisition) : reply.code(422).send({ error: r.error }); });
  app.get("/requisitions/:id", async (req, reply) => { const v = await ph.requisitionView((req.params as { id: string }).id); return v ?? reply.code(404).send({ error: "Requisição inexistente." }); });
  app.post("/requisitions/:id/serve", { preHandler: mgr }, async (req, reply) => { const r = await ph.serveRequisition((req.params as { id: string }).id, req.user.name); return r.ok ? r : reply.code(422).send({ error: r.error }); });
  app.get("/requisitions/:id/voucher", async (req, reply) => { const tipo = (req.query as { tipo?: string }).tipo === "REQUISICAO" ? "REQUISICAO" : "SOLICITACAO"; const v = await ph.requisitionVoucher((req.params as { id: string }).id, tipo); return v ?? reply.code(404).send({ error: "Requisição inexistente." }); });

  // compras
  app.get("/purchase/suggest", async (req) => ph.suggestPurchase(String((req.query as { unitId?: string }).unitId ?? "")));
  app.get("/purchase", async () => { const rs = await db.purchaseRequest.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { lines: true } }); return rs.map((r) => ({ id: r.id, number: r.number, status: r.status, expectedDate: r.expectedDate, lines: r.lines.length, createdAt: r.createdAt })); });
  app.post("/purchase", { preHandler: mgr }, async (req, reply) => { const b = z.object({ unitId: z.string(), expectedDate: z.string().optional() }).parse(req.body); const r = await ph.createPurchaseRequest({ unitId: b.unitId, auto: true, expectedDate: b.expectedDate ? day(b.expectedDate) : undefined, by: req.user.name }); return r.ok ? reply.code(201).send(r.request) : reply.code(422).send({ error: r.error }); });
  app.post("/purchase/:id/import", { preHandler: mgr }, async (req, reply) => { const b = z.object({ csv: z.string(), from: z.string().optional(), to: z.string().optional() }).parse(req.body); const r = await ph.importPurchaseOrder((req.params as { id: string }).id, b.csv, req.user.name, { from: b.from ? day(b.from) : undefined, to: b.to ? day(b.to) : undefined }); return r.ok ? r : reply.code(422).send({ error: r.error }); });

  // relatórios
  app.get("/reports/supply", async (req, reply) => { const q = z.object({ unitId: z.string().optional(), days: z.coerce.number().int().optional() }).parse(req.query); const r = await ph.supplyReport({ unitId: q.unitId, days: q.days }); return r.ok ? r : reply.code(422).send({ error: r.error }); });
  app.get("/reports/forecast", async (req) => { const q = z.object({ itemId: z.string(), unitId: z.string() }).parse(req.query); return ph.stockForecast(q.itemId, q.unitId); });
  app.get("/reports/bmpo", async (req) => { const q = z.object({ tipo: z.enum(["TRIMESTRAL", "ANUAL"]).default("TRIMESTRAL"), ano: z.coerce.number().int().default(new Date().getFullYear()), tri: z.coerce.number().int().min(1).max(4).default(1), unitId: z.string().optional() }).parse(req.query); return ph.bmpo({ ...ph.period344(q.tipo, q.ano, q.tri), unitId: q.unitId }); });
  app.get("/reports/rmnra", async (req, reply) => { const q = z.object({ mes: month, unitId: z.string().optional() }).parse(req.query); const r = await ph.rmnra(q.mes, q.unitId); return r.ok ? r : reply.code(422).send({ error: r.error }); });
  app.get("/reports/livro/:itemId", async (req, reply) => { const q = z.object({ tipo: z.enum(["TRIMESTRAL", "ANUAL"]).default("TRIMESTRAL"), ano: z.coerce.number().int().default(new Date().getFullYear()), tri: z.coerce.number().int().min(1).max(4).default(1), unitId: z.string().optional() }).parse(req.query); const r = await ph.livroRegistro((req.params as { itemId: string }).itemId, { ...ph.period344(q.tipo, q.ano, q.tri), unitId: q.unitId }); return r.ok ? r : reply.code(422).send({ error: r.error }); });
  app.get("/reports/consolidated/:itemId", async (req) => ph.consolidatedBalance((req.params as { itemId: string }).itemId));
  app.get("/declaration", async (req, reply) => { const q = z.object({ patientId: z.string(), date: z.string().optional() }).parse(req.query); const r = await ph.pickupDeclaration({ patientId: q.patientId, date: q.date ? day(q.date) : undefined }); return r.ok ? r : reply.code(422).send({ error: r.error }); });
}
