import { db } from "./db";

/** Lotes utilizáveis (não bloqueados, não vencidos, saldo > 0) por validade crescente (FEFO). */
export async function fefoLots(itemId: string, unitId: string) {
  return db.stockLot.findMany({ where: { itemId, unitId, blocked: false, qty: { gt: 0 }, expiry: { gt: new Date() } }, orderBy: { expiry: "asc" } });
}

export async function balance(itemId: string, unitId: string) {
  const a = await db.stockLot.aggregate({ where: { itemId, unitId, blocked: false, expiry: { gt: new Date() } }, _sum: { qty: true } });
  return a._sum.qty ?? 0;
}

export type DispenseOutcome = { ok: boolean; message: string; warn?: string };

/** Baixa FEFO; registra uma movimentação por lote consumido. */
export async function dispense(opts: { itemId: string; unitId: string; qty: number; patientId?: string | null; prescriptionNumber?: string | null; userName: string; costCenterId?: string | null }): Promise<DispenseOutcome> {
  const item = await db.item.findUnique({ where: { id: opts.itemId } });
  if (!item) return { ok: false, message: "Item não encontrado." };
  const pharm = await import("./pharmCore"); const closed = await pharm.competenceBlock(); if (closed) return { ok: false, message: closed };
  if (opts.costCenterId) { const cc = await db.costCenter.findUnique({ where: { id: opts.costCenterId } }); if (!cc || !cc.active) return { ok: false, message: "Centro de custo inexistente ou inativo." }; }
  const early = opts.patientId ? await pharm.earlyDispenseWarning(opts.patientId, opts.itemId) : null;
  const lots = await fefoLots(opts.itemId, opts.unitId);
  const total = lots.reduce((a, l) => a + l.qty, 0);
  if (total < opts.qty) return { ok: false, message: `Saldo insuficiente de ${item.name} neste local (disponível ${total}, solicitado ${opts.qty}).` };
  let left = opts.qty;
  for (const l of lots) {
    if (left <= 0) break;
    const take = Math.min(l.qty, left);
    await db.stockLot.update({ where: { id: l.id }, data: { qty: { decrement: take } } });
    await db.stockMovement.create({ data: { type: "SAIDA", itemId: opts.itemId, lotId: l.id, unitId: opts.unitId, qty: take, patientId: opts.patientId ?? null, prescriptionNumber: opts.prescriptionNumber ?? null, userName: opts.userName, costCenterId: opts.costCenterId ?? null } });
    left -= take;
  }
  const after = await balance(opts.itemId, opts.unitId);
  return { ok: true, message: `${item.name}: ${opts.qty} dispensado(s).`, warn: [after <= item.minStock ? `Atenção: ${item.name} abaixo do estoque mínimo (${after}/${item.minStock}).` : "", early ?? ""].filter(Boolean).join(" ") || undefined };
}

export async function sameDayDispensation(patientId: string, itemId: string) {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  return db.stockMovement.findFirst({ where: { patientId, itemId, type: "SAIDA", at: { gte: start } }, include: { patient: true } }).then(async (m) => (m ? { ...m, unit: await db.unit.findUnique({ where: { id: m.unitId } }) } : null));
}
