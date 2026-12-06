import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import * as wl from "../lib/waitlistCore";
import * as ext from "../lib/agendaExt";
import { guard, requireRoles, MANAGERS } from "../auth";

const DAY = 86_400_000;

/** Regulação: lista de espera com prioridade e posição na fila, etapas (situações) com prazos, agendamento a partir da lista e ações do regulador. */
export async function regulacaoRoutes(app: FastifyInstance) {
  app.addHook("preHandler", guard("regulacao"));
  app.addHook("onReady", async () => { await wl.ensureSituations(); });

  const names = async () => ({ specs: new Map((await db.specialty.findMany()).map((s) => [s.id, s.name])), procs: new Map((await db.procedure.findMany()).map((p) => [p.code, p.name])), units: new Map((await db.unit.findMany()).map((u) => [u.id, u.name])) });

  app.get("/resumo", async (req) => { const c = await wl.waitingCounts(); const { specs, procs } = await names(); return { total: c.total, bySpecialty: c.bySpecialty.map((x) => ({ name: specs.get(x.key) ?? x.key, n: x.n })).sort((a, b) => b.n - a.n), byProcedure: c.byProcedure.map((x) => ({ name: procs.get(x.key) ?? x.key, n: x.n })).sort((a, b) => b.n - a.n), pendingForRegulator: await ext.pendingForRegulator(req.user) }; });
  app.get("/situacoes", async () => db.waitlistSituation.findMany({ where: { active: true }, orderBy: { name: "asc" } }));

  app.get("/fila", async (req) => {
    const q = z.object({ kind: z.string().optional(), status: z.string().optional(), situation: z.string().optional(), specialtyId: z.string().optional(), q: z.string().optional() }).parse(req.query);
    const u = await db.user.findUnique({ where: { id: req.user.id } }); const rows = await wl.listEntries({ kind: q.kind, status: q.status, situation: q.situation, specialtyId: q.specialtyId, viewer: { unitId: req.user.unitId, role: req.user.role, waitlistSpecialtyIds: u?.waitlistSpecialtyIds, waitlistProcedureCodes: u?.waitlistProcedureCodes } });
    const { specs, procs, units } = await names(); const term = (q.q ?? "").trim().toLowerCase(); const now = Date.now();
    return rows.filter((e) => !term || e.patient.name.toLowerCase().includes(term)).slice(0, 200).map((e) => ({ id: e.id, position: e.position, patientId: e.patientId, patient: e.patient.name, kind: e.kind, destination: (e.specialtyId && specs.get(e.specialtyId)) || (e.procedureCode && procs.get(e.procedureCode)) || "—", priority: e.priority, criterion: e.priorityCriterion, status: e.status, situation: e.situation, origin: e.originUnit ? units.get(e.originUnit) ?? "—" : "—", requestedAt: e.requestedAt, waitingDays: Math.floor((now - e.requestedAt.getTime()) / DAY) }));
  });

  app.get("/fila/:id", async (req, reply) => {
    const { id } = req.params as { id: string }; const e = await db.waitlistEntry.findUnique({ where: { id }, include: { patient: true, stages: { orderBy: { at: "asc" } } } }); if (!e) return reply.code(404).send({ error: "Lista de espera inexistente." });
    const { specs, procs, units } = await names(); const v = await wl.waitlistVoucher(id); const dur = wl.stageDurations(e.stages);
    return { id: e.id, patientId: e.patientId, patient: e.patient.name, kind: e.kind, destination: (e.specialtyId && specs.get(e.specialtyId)) || (e.procedureCode && procs.get(e.procedureCode)) || "—", specialtyId: e.specialtyId, procedureCode: e.procedureCode, priority: e.priority, criterion: e.priorityCriterion, status: e.status, situation: e.situation, position: v?.posicao ?? null, origin: e.originUnit ? units.get(e.originUnit) ?? "—" : "—", requestedAt: e.requestedAt, justification: e.justification, cid: e.cid, stages: e.stages.map((s, i) => ({ id: s.id, situation: s.situation, at: s.at, responsible: s.responsible, priority: s.priority, justification: s.justification, observation: s.observation, days: dur[i]?.days ?? 0 })) };
  });

  app.post("/inscricoes", async (req, reply) => {
    const b = z.object({ patientId: z.string(), kind: z.enum(["CONSULTA", "EXAME", "PROCEDIMENTO"]).optional(), specialtyId: z.string().nullish(), procedureCode: z.string().nullish(), priority: z.number().int().min(1).max(4).optional(), originUnit: z.string().nullish(), cid: z.string().optional(), justification: z.string().optional(), isReturn: z.boolean().optional(), notes: z.string().optional() }).parse(req.body);
    const r = await wl.enroll({ ...b, role: req.user.role, by: req.user.name, originUnit: b.originUnit ?? req.user.unitId }); if (!r.ok) return reply.code(422).send({ error: r.errors.join(" "), errors: r.errors });
    await audit({ user: req.user, entity: "WaitlistEntry", entityId: r.entry.id, action: "INSERT", after: { kind: r.entry.kind, prioridade: r.entry.priority } }); return reply.code(201).send({ id: r.entry.id, priority: r.entry.priority, locked: r.locked });
  });

  app.post("/fila/:id/etapas", async (req, reply) => {
    const { id } = req.params as { id: string }; const b = z.object({ situation: z.string(), justification: z.string().optional(), observation: z.string().optional(), priority: z.number().int().min(1).max(4).optional() }).parse(req.body);
    const r = await wl.moveStage(id, { ...b, role: req.user.role, by: req.user.name }); if (!r.ok) return reply.code(422).send({ error: r.error }); await audit({ user: req.user, entity: "WaitlistEntry", entityId: id, action: "UPDATE", after: { etapa: b.situation } }); return { ok: true };
  });

  app.post("/fila/:id/agendar", async (req, reply) => {
    const { id } = req.params as { id: string }; const b = z.object({ agendaId: z.string(), time: z.string().regex(/^\d{2}:\d{2}$/) }).parse(req.body);
    const r = await wl.scheduleFromEntry(id, b.agendaId, b.time, req.user.name, req.user.role); if (!r.ok) return reply.code(422).send({ error: r.errors.join(" "), errors: r.errors }); await audit({ user: req.user, entity: "Appointment", entityId: r.appointment.id, action: "INSERT", after: { origem: "lista de espera", lista: id } }); return { appointmentId: r.appointment.id, linked: r.linked.length };
  });
  app.get("/fila/:id/agendas", async (req, reply) => {
    const { id } = req.params as { id: string }; const e = await db.waitlistEntry.findUnique({ where: { id } }); if (!e) return reply.code(404).send({ error: "Lista de espera inexistente." });
    const as = await db.agenda.findMany({ where: { status: "ATIVA", date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) }, ...(e.specialtyId ? { specialtyId: e.specialtyId } : {}), ...(e.destUnit ? { unitId: e.destUnit } : {}) }, include: { professional: true, appointments: { select: { status: true } } }, orderBy: [{ date: "asc" }, { startTime: "asc" }], take: 12 });
    return as.map((a) => ({ id: a.id, date: a.date, professional: a.professional.name, free: Math.max(0, a.slots - a.reserved - a.appointments.filter((x) => x.status !== "CANCELADO").length) })).filter((a) => a.free > 0);
  });

  const reg = requireRoles(MANAGERS);
  app.get("/criterios", async () => ext.criteriaList());
  app.post("/fila/:id/criterio", { preHandler: reg }, async (req, reply) => { const b = z.object({ criterion: z.string().nullable() }).parse(req.body); const r = await ext.setPriorityCriterion((req.params as { id: string }).id, b.criterion, req.user.name, req.user.role); return r.ok ? { ok: true } : reply.code(422).send({ error: r.error }); });
  app.post("/ordenar", { preHandler: reg }, async (req, reply) => { const b = z.object({ ids: z.array(z.string()).min(1) }).parse(req.body); const r = await ext.orderQueue(b.ids, req.user.role); return r.ok ? { ok: true } : reply.code(422).send({ error: r.error }); });
}
