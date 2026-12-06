import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { RISK } from "../lib/clinical";
import { ageOf, nameInitials } from "../lib/format";
import { getPanelConfig, recentCalls } from "../lib/panel";
import { guard, requireRoles } from "../auth";

const OPEN = ["AGUARDANDO", "TRIAGEM", "EM_ATENDIMENTO"];
const CLINICAL = ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO"]; // triagem, chamada e atendimento
const vitals = z.object({
  pa: z.string().regex(/^\d{2,3}\s*[x/]\s*\d{2,3}$/, "Pressão arterial inválida (ex.: 120x80).").optional().or(z.literal("")),
  fc: z.coerce.number().int().min(20, "Frequência cardíaca inválida.").max(250, "Frequência cardíaca inválida.").optional(),
  temp: z.coerce.number().min(30, "Temperatura inválida.").max(45, "Temperatura inválida.").optional(),
  sat: z.coerce.number().min(0, "Saturação inválida.").max(100, "Saturação inválida.").optional(),
  dor: z.coerce.number().int().min(0, "Dor de 0 a 10.").max(10, "Dor de 0 a 10.").optional(),
});
const minutes = (from: Date, now = Date.now()) => Math.max(0, Math.round((now - from.getTime()) / 60_000));

/** Pronto Atendimento: recepção, classificação de risco (Manchester), fila por risco com tempo-alvo, chamada no painel, início e fim do atendimento. */
export async function prontoRoutes(app: FastifyInstance) {
  app.addHook("preHandler", guard("pronto"));
  const clinical = requireRoles(CLINICAL);

  app.get("/fila", async () => {
    const es = await db.encounter.findMany({ where: { status: { in: OPEN } }, include: { patient: true }, orderBy: { arrivedAt: "asc" } }); const now = Date.now();
    const rows = es.map((e) => { const r = e.riskLevel ? RISK[e.riskLevel] : null; const wait = minutes(e.arrivedAt, now); return { id: e.id, patientId: e.patientId, patient: e.patient.useSocial && e.patient.socialName ? e.patient.socialName : e.patient.name, age: ageOf(e.patient.birthDate), status: e.status, risk: e.riskLevel, riskName: r?.name ?? "Aguardando classificação", color: r?.color ?? "#94a3b8", maxWait: r?.maxWait ?? null, waitMin: wait, overdue: r ? wait > r.maxWait : false, complaint: e.complaint, arrivedAt: e.arrivedAt, professional: e.professionalName, sector: e.sector }; });
    rows.sort((a, b) => (a.status === "EM_ATENDIMENTO" ? 1 : 0) - (b.status === "EM_ATENDIMENTO" ? 1 : 0) || (a.risk ?? 9) - (b.risk ?? 9) || a.arrivedAt.getTime() - b.arrivedAt.getTime());
    const waiting = rows.filter((r) => r.status !== "EM_ATENDIMENTO");
    return { rows, stats: { waiting: waiting.length, inCare: rows.length - waiting.length, overdue: waiting.filter((r) => r.overdue).length, avgWaitMin: waiting.length ? Math.round(waiting.reduce((s, r) => s + r.waitMin, 0) / waiting.length) : 0, byRisk: [1, 2, 3, 4, 5].map((k) => ({ risk: k, name: RISK[k].name, color: RISK[k].color, n: waiting.filter((r) => r.risk === k).length })) } };
  });

  app.get("/config", async () => ({ risks: RISK, panel: await getPanelConfig() }));

  app.get("/:id", async (req, reply) => {
    const e = await db.encounter.findUnique({ where: { id: (req.params as { id: string }).id }, include: { patient: true } }); if (!e) return reply.code(404).send({ error: "Atendimento inexistente." });
    return { id: e.id, patient: e.patient.name, patientId: e.patientId, age: ageOf(e.patient.birthDate), status: e.status, risk: e.riskLevel, complaint: e.complaint, vitals: e.vitals ? JSON.parse(e.vitals) : null, assessment: e.assessment, plan: e.plan, cid: e.cid, arrivedAt: e.arrivedAt, startedAt: e.startedAt, endedAt: e.endedAt };
  });

  app.post("/recepcao", async (req, reply) => {
    const b = z.object({ patientId: z.string(), complaint: z.string().trim().max(300).optional(), type: z.enum(["PA", "CONSULTA", "ENFERMAGEM"]).default("PA") }).parse(req.body);
    const p = await db.patient.findUnique({ where: { id: b.patientId } }); if (!p || !p.active) return reply.code(422).send({ error: "Paciente não encontrado ou inativo." });
    const open = await db.encounter.findFirst({ where: { patientId: b.patientId, status: { in: OPEN } } }); if (open) return reply.code(422).send({ error: "O paciente já está na fila de atendimento." });
    const unit = await db.unit.findFirst({ where: { type: "PA" } }); const e = await db.encounter.create({ data: { patientId: b.patientId, type: b.type, unitId: unit?.id, complaint: b.complaint || null, status: "AGUARDANDO" } });
    await audit({ user: req.user, entity: "Encounter", entityId: e.id, action: "INSERT", after: { paciente: p.name, tipo: b.type } }); return reply.code(201).send({ id: e.id });
  });

  app.post("/:id/triagem", { preHandler: clinical }, async (req, reply) => {
    const { id } = req.params as { id: string }; const b = z.object({ risk: z.number().int().min(1, "Classificação de risco de 1 a 5.").max(5, "Classificação de risco de 1 a 5."), complaint: z.string().trim().optional(), vitals }).parse(req.body);
    const before = await db.encounter.findUnique({ where: { id } }); if (!before || !OPEN.includes(before.status) || before.status === "EM_ATENDIMENTO") return reply.code(422).send({ error: "Atendimento inexistente ou já iniciado." });
    const clean = Object.fromEntries(Object.entries(b.vitals).filter(([, v]) => v !== undefined && v !== ""));
    const after = await db.encounter.update({ where: { id }, data: { status: "TRIAGEM", riskLevel: b.risk, complaint: b.complaint || before.complaint, vitals: JSON.stringify(clean), triagedAt: new Date() } }); await audit({ user: req.user, entity: "Encounter", entityId: id, action: "UPDATE", before, after: { risco: b.risk } }); return { ok: true, risk: RISK[b.risk].name };
  });

  app.post("/:id/chamar", { preHandler: clinical }, async (req, reply) => {
    const { id } = req.params as { id: string }; const b = z.object({ sector: z.string().min(1).default("Consultório 1"), room: z.string().optional() }).parse(req.body);
    const e = await db.encounter.findUnique({ where: { id }, include: { patient: true } }); if (!e || !OPEN.includes(e.status)) return reply.code(422).send({ error: "Atendimento inexistente ou encerrado." });
    const sectors = (await getPanelConfig()).sectors; if (!sectors.includes(b.sector)) return reply.code(422).send({ error: "Setor inexistente no painel." });
    const c = await db.panelCall.create({ data: { patientInitials: nameInitials(e.patient.useSocial && e.patient.socialName ? e.patient.socialName : e.patient.name), sector: b.sector, unitId: e.unitId, room: b.room || null } }); await db.encounter.update({ where: { id }, data: { sector: b.sector } });
    await audit({ user: req.user, entity: "PanelCall", entityId: c.id, action: "OTHER", after: { evento: "Chamada no painel", setor: b.sector } }); return { ok: true, callId: c.id };
  });

  app.post("/:id/iniciar", { preHandler: clinical }, async (req, reply) => {
    const { id } = req.params as { id: string }; const e = await db.encounter.findUnique({ where: { id } }); if (!e || !["AGUARDANDO", "TRIAGEM"].includes(e.status)) return reply.code(422).send({ error: "Atendimento inexistente ou já iniciado." });
    if (e.type === "PA" && !e.riskLevel) return reply.code(422).send({ error: "Classifique o risco do paciente antes de iniciar o atendimento." });
    await db.encounter.update({ where: { id }, data: { status: "EM_ATENDIMENTO", startedAt: new Date(), professionalName: req.user.name } }); await audit({ user: req.user, entity: "Encounter", entityId: id, action: "UPDATE", after: { status: "EM_ATENDIMENTO" } }); return { ok: true };
  });

  app.post("/:id/finalizar", { preHandler: clinical }, async (req, reply) => {
    const { id } = req.params as { id: string }; const b = z.object({ assessment: z.string().trim().min(3, "Informe a avaliação."), plan: z.string().trim().min(3, "Informe a conduta."), cid: z.string().regex(/^[A-TV-Z]\d{2}(\.\d{1,2})?$/, "CID inválido.").optional().or(z.literal("")) }).parse(req.body);
    const e = await db.encounter.findUnique({ where: { id } }); if (!e || e.status !== "EM_ATENDIMENTO") return reply.code(422).send({ error: "Só é possível finalizar um atendimento em andamento." });
    await db.encounter.update({ where: { id }, data: { status: "FINALIZADO", endedAt: new Date(), assessment: b.assessment, plan: b.plan, cid: b.cid || null } }); await audit({ user: req.user, entity: "Encounter", entityId: id, action: "UPDATE", after: { status: "FINALIZADO" } }); return { ok: true };
  });
}

/** Painel de TV: público (sem login) e só com iniciais, sem dados pessoais. */
export async function painelRoutes(app: FastifyInstance) {
  app.get("/publico", async () => {
    const [cfg, calls] = await Promise.all([getPanelConfig(), recentCalls(8)]);
    return { title: cfg.title, color: cfg.color, news: cfg.news, newsSeconds: cfg.newsSeconds, template: cfg.template, calls: calls.map((c) => ({ id: c.id, initials: c.patientInitials, sector: c.sector, room: c.room, calledAt: c.calledAt })) };
  });
}
