import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { slotTimes, coveredTimes } from "../lib/scheduling";
import * as core from "../lib/agendaCore";
import * as ops from "../lib/agendaOps";
import * as cap from "../lib/agendaCap";
import * as reg from "../lib/agendaReg";
import * as ext from "../lib/agendaExt";
import { guard, requireRoles, MANAGERS } from "../auth";

const day = (v: string) => new Date(`${v}T12:00:00`);
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const bookBody = z.object({ agendaId: z.string(), time: z.string().regex(/^\d{2}:\d{2}$/), patientId: z.string(), originUnitId: z.string().nullish(), procedureCode: z.string().nullish(), encaixe: z.boolean().optional(), reasonId: z.string().nullish(), userGroupId: z.string().nullish(), riskLevel: z.string().nullish(), qty: z.number().int().optional(), priority: z.number().int().min(1).max(4).optional(), span: z.number().int().optional(), override: z.boolean().optional(), esusLocal: z.string().nullish(), agreementId: z.string().nullish() });

/** Agendamento: agendas, grade de horários, validação e marcação com todas as regras, cancelamento, regras por horário, grupos, sobras e comprovante. */
export async function agendaRoutes(app: FastifyInstance) {
  app.addHook("preHandler", guard("agenda"));

  app.get("/agendas", async (req) => {
    const q = z.object({ from: z.string().optional(), to: z.string().optional(), specialtyId: z.string().optional(), unitId: z.string().optional(), professionalId: z.string().optional() }).parse(req.query);
    const from = q.from ? day(q.from) : dayStart(new Date()), to = q.to ? day(q.to) : new Date(from.getTime() + 13 * 86_400_000);
    const as = await db.agenda.findMany({ where: { date: { gte: dayStart(from), lt: new Date(dayStart(to).getTime() + 86_400_000) }, ...(q.specialtyId ? { specialtyId: q.specialtyId } : {}), ...(q.unitId ? { unitId: q.unitId } : {}), ...(q.professionalId ? { professionalId: q.professionalId } : {}) }, include: { professional: true, specialty: true, appointments: { select: { status: true } } }, orderBy: [{ date: "asc" }, { startTime: "asc" }], take: 300 });
    const units = new Map((await db.unit.findMany()).map((u) => [u.id, u.name]));
    const out = []; for (const a of as) { const used = a.appointments.filter((x) => x.status !== "CANCELADO").length; const h = await core.holidayFor(a.date, a.unitId, "AGENDAMENTO", a.ignoreHoliday); out.push({ id: a.id, date: a.date, startTime: a.startTime, intervalMin: a.intervalMin, slots: a.slots, reserved: a.reserved, used, free: Math.max(0, a.slots - a.reserved - used), professional: a.professional.name, specialty: a.specialty.name, unit: units.get(a.unitId) ?? "—", room: a.room, status: a.status, holiday: h?.description ?? null }); }
    return out;
  });

  app.get("/agendas/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const a = await db.agenda.findUnique({ where: { id }, include: { professional: true, specialty: true, reserves: { include: { reason: true } }, appointments: { include: { patient: { select: { id: true, name: true } } }, orderBy: { time: "asc" } } } });
    if (!a) return reply.code(404).send({ error: "Agenda inexistente." });
    const times = slotTimes(a.startTime, a.slots, a.intervalMin); const live = a.appointments.filter((x) => x.status !== "CANCELADO"); const byTime = new Map(live.filter((x) => !x.isEncaixe).map((x) => [x.time, x])); const cov = coveredTimes(times, live.filter((x) => !x.isEncaixe)); const tech = new Set(times.slice(times.length - a.reserved)); const resv = new Map(a.reserves.map((r) => [r.time, r]));
    const [holiday, block, rules, capacity, unit] = await Promise.all([core.holidayFor(a.date, a.unitId, "AGENDAMENTO", a.ignoreHoliday), core.blockFor(a), reg.listSlotRules(a.id), cap.agendaCapacity(a.id), db.unit.findUnique({ where: { id: a.unitId } })]);
    const slots = []; for (const t of times) { const ap = byTime.get(t); const blocked = await core.blockFor(a, t); slots.push({ time: t, state: ap ? "OCUPADO" : cov.has(t) ? "OCUPADO" : resv.has(t) ? "RESERVADO" : tech.has(t) ? "RESERVA_TECNICA" : blocked ? "BLOQUEADO" : "LIVRE", appointment: ap ? { id: ap.id, patient: ap.patient.name, patientId: ap.patientId, status: ap.status, protocol: ap.notes, auto: ap.auto, userGroupId: ap.userGroupId } : null, reserve: resv.get(t)?.reason.name ?? null }); }
    return { id: a.id, date: a.date, startTime: a.startTime, intervalMin: a.intervalMin, professional: a.professional.name, specialty: a.specialty.name, unit: unit?.name ?? "—", unitId: a.unitId, room: a.room, status: a.status, obs: a.obs, allowEncaixe: a.allowEncaixe, holiday: holiday?.description ?? null, block: block ? { reason: block.reason, timeFrom: block.timeFrom, timeTo: block.timeTo } : null, slots, encaixes: live.filter((x) => x.isEncaixe).map((x) => ({ id: x.id, time: x.time, patient: x.patient.name, auth: x.encaixeAuth })), rules, capacity };
  });

  app.get("/calendar", async (req) => { const q = z.object({ year: z.coerce.number().int(), month: z.coerce.number().int().min(1).max(12), specialtyId: z.string().optional(), unitId: z.string().optional() }).parse(req.query); return core.monthCalendar(q.year, q.month, { specialtyId: q.specialtyId, unitId: q.unitId }); });

  const toInput = (b: z.infer<typeof bookBody>, user: { name: string; role: string; unitId: string | null }): core.BookInput => ({ agendaId: b.agendaId, time: b.time, patientId: b.patientId, role: user.role, by: user.name, encaixe: b.encaixe, originUnitId: b.originUnitId ?? null, procedureCode: b.procedureCode ?? null, priority: b.priority, span: b.span, reasonId: b.reasonId ?? null, userGroupId: b.userGroupId ?? null, riskLevel: b.riskLevel ?? null, qty: b.qty, esusLocal: b.esusLocal ?? null, agreementId: b.agreementId ?? null, accessUnitId: user.unitId, override: b.override && MANAGERS.includes(user.role) });
  app.post("/validate", async (req) => { const v = await core.validateBooking(toInput(bookBody.parse(req.body), req.user)); return { blocks: v.blocks, warns: v.warns, ok: v.blocks.length === 0 }; });
  app.post("/book", async (req, reply) => {
    const r = await core.bookAppointment(toInput(bookBody.parse(req.body), req.user)); if (!r.ok) return reply.code(422).send({ error: r.errors.join(" "), errors: r.errors, warns: r.warns });
    await audit({ user: req.user, entity: "Appointment", entityId: r.appointment.id, action: "INSERT", after: r.appointment }); return reply.code(201).send({ appointment: r.appointment, warns: r.warns, needsAuth: r.needsAuth });
  });

  app.get("/appointments", async (req) => {
    const q = z.object({ patientId: z.string().optional(), date: z.string().optional(), professionalId: z.string().optional() }).parse(req.query);
    if (q.patientId) return ext.historyFor(q.patientId); const list = await core.appointmentsOn(q.date ? day(q.date) : new Date(), q.professionalId); return list.map((a) => ({ id: a.id, time: a.time, status: a.status, patient: a.patient.name, protocol: a.notes }));
  });
  app.post("/appointments/:id/cancel", async (req, reply) => { const { id } = req.params as { id: string }; const b = z.object({ reason: z.string().min(1, "Informe o motivo do cancelamento.") }).parse(req.body); const r = await core.cancelAppointment(id, { reason: b.reason, by: req.user.name }); if (!r.ok) return reply.code(422).send({ error: r.error }); await audit({ user: req.user, entity: "Appointment", entityId: id, action: "UPDATE", after: { cancelado: true, motivo: b.reason } }); return { ok: true, returnedToWaitlist: r.returned }; });
  app.post("/appointments/:id/status", async (req, reply) => { const { id } = req.params as { id: string }; const b = z.object({ status: z.enum(["CONFIRMADO", "ATENDIDO", "FALTOU"]) }).parse(req.body); const ap = await db.appointment.findUnique({ where: { id } }); if (!ap || ap.status === "CANCELADO") return reply.code(422).send({ error: "Agendamento inexistente ou cancelado." }); await db.appointment.update({ where: { id }, data: { status: b.status } }); await core.ev(id, "STATUS", `Situação: ${b.status}`, req.user.name); return { ok: true }; });
  app.get("/appointments/:id/voucher", async (req, reply) => { const { id } = req.params as { id: string }; if (!(await core.canPrintVoucher(id))) return reply.code(422).send({ error: "Comprovante indisponível: encaixe ainda não autorizado." }); const v = await ops.voucherData(id); return v ?? reply.code(404).send({ error: "Agendamento inexistente." }); });

  app.get("/leftovers", async (req) => { const q = z.object({ unitId: z.string().optional(), specialtyId: z.string().optional(), originUnitId: z.string().optional(), from: z.string().optional(), to: z.string().optional() }).parse(req.query); return ops.leftoverSearch({ unitId: q.unitId, specialtyId: q.specialtyId, originUnitId: q.originUnitId, from: q.from ? day(q.from) : undefined, to: q.to ? day(q.to) : undefined, role: req.user.role }); });

  // regras por horário e motivos
  app.get("/agendas/:id/rules", async (req) => reg.listSlotRules((req.params as { id: string }).id));
  app.post("/agendas/:id/rules", { preHandler: requireRoles(MANAGERS) }, async (req, reply) => { const b = z.object({ time: z.string().optional(), turn: z.string().optional(), reasonId: z.string().optional(), procedureCodes: z.array(z.string()).optional(), access: z.string().optional(), roles: z.array(z.string()).optional(), originUnits: z.array(z.string()).optional() }).parse(req.body); const r = await reg.setSlotRule({ agendaId: (req.params as { id: string }).id, ...b }); if (!r.ok) return reply.code(422).send({ error: r.error }); return reply.code(201).send(r.rule); });
  app.delete("/rules/:ruleId", { preHandler: requireRoles(MANAGERS) }, async (req, reply) => { const r = await reg.removeSlotRule((req.params as { ruleId: string }).ruleId); return r.ok ? { ok: true } : reply.code(404).send({ error: r.error }); });
  app.get("/reasons", async () => db.visitReason.findMany({ orderBy: { name: "asc" } }));
  app.post("/reasons", { preHandler: requireRoles(MANAGERS) }, async (req, reply) => { const b = z.object({ name: z.string() }).parse(req.body); const r = await reg.addReason(b.name); return r.ok ? reply.code(201).send(r.reason) : reply.code(422).send({ error: r.error }); });

  // grupos de usuários
  app.get("/groups", async () => { const gs = await db.userGroup.findMany({ orderBy: { name: "asc" }, include: { members: true } }); return gs.map((g) => ({ id: g.id, name: g.name, active: g.active, members: g.members.length })); });
  app.post("/groups", { preHandler: requireRoles(MANAGERS) }, async (req, reply) => { const b = z.object({ name: z.string() }).parse(req.body); const r = await reg.createUserGroup(b.name); return r.ok ? reply.code(201).send(r.group) : reply.code(422).send({ error: r.error }); });
  app.get("/groups/:id/members", async (req) => reg.listGroupMembers((req.params as { id: string }).id));
  app.post("/groups/:id/members", { preHandler: requireRoles(MANAGERS) }, async (req, reply) => { const b = z.object({ patientId: z.string() }).parse(req.body); const r = await reg.addGroupMember((req.params as { id: string }).id, b.patientId); return r.ok ? reply.code(201).send({ ok: true }) : reply.code(422).send({ error: r.error }); });
  app.post("/groups/:id/book", async (req, reply) => { const b = z.object({ agendaId: z.string() }).parse(req.body); const r = await reg.bookUserGroup({ groupId: (req.params as { id: string }).id, agendaId: b.agendaId, role: req.user.role, by: req.user.name }); return r.ok ? { appointmentIds: r.appointmentIds } : reply.code(422).send({ error: r.error }); });
}
