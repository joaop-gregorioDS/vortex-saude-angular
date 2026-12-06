import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db";
import { audit } from "../lib/audit";
import { phoneticKey } from "../lib/phonetic";
import { onlyDigits, validCPF, ageOf } from "../lib/format";
import { validCns } from "../lib/billCore";
import { findDuplicates, duplicateGroups } from "../lib/patients";
import { guard, requireRoles, MANAGERS } from "../auth";

const day = (v: string) => new Date(`${v}T12:00:00`);
const body = z.object({
  name: z.string().trim().min(3, "Informe o nome completo.").refine((n) => n.split(/\s+/).length >= 2, "Informe o nome completo (nome e sobrenome)."),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de nascimento inválida."), sex: z.enum(["M", "F"], { message: "Informe o sexo (M ou F)." }), motherName: z.string().trim().min(3, "Informe o nome da mãe."),
  cpf: z.string().optional(), cns: z.string().optional(), rg: z.string().optional(), socialName: z.string().optional(), phone: z.string().optional(), email: z.string().email("E-mail inválido.").optional().or(z.literal("")),
  cep: z.string().optional(), street: z.string().optional(), number: z.string().optional(), district: z.string().optional(), city: z.string().optional(), uf: z.string().max(2).optional(), confirmDuplicate: z.boolean().optional(),
});

/** Cadastro de pacientes: busca, ficha com histórico, validação de CPF/CNS, consistência de duplicidades (documento bloqueia; nome fonético + nascimento alerta). */
export async function pacienteRoutes(app: FastifyInstance) {
  app.addHook("preHandler", guard("pacientes"));

  app.get("/", async (req) => {
    const q = z.object({ q: z.string().optional(), page: z.coerce.number().int().min(1).default(1), size: z.coerce.number().int().min(5).max(50).default(15) }).parse(req.query); const term = (q.q ?? "").trim(); const digits = onlyDigits(term);
    const where = { active: true, ...(term ? { OR: [{ name: { contains: term } }, { socialName: { contains: term } }, ...(digits.length >= 3 ? [{ cpf: { contains: digits } }, { cns: { contains: digits } }] : [])] } : {}) };
    const [total, rows] = await Promise.all([db.patient.count({ where }), db.patient.findMany({ where, orderBy: { name: "asc" }, skip: (q.page - 1) * q.size, take: q.size, select: { id: true, name: true, socialName: true, birthDate: true, sex: true, cpf: true, cns: true, phone: true, city: true } })]);
    return { total, page: q.page, size: q.size, rows: rows.map((p) => ({ ...p, age: ageOf(p.birthDate) })) };
  });

  app.get("/duplicados", { preHandler: requireRoles(MANAGERS) }, async () => (await duplicateGroups()).map((g) => g.map((p) => ({ id: p.id, name: p.name, birthDate: p.birthDate, motherName: p.motherName, cpf: p.cpf, cns: p.cns }))));

  app.get("/:id", async (req, reply) => {
    const { id } = req.params as { id: string }; const p = await db.patient.findUnique({ where: { id }, include: { notes: { orderBy: { at: "desc" }, take: 10 } } }); if (!p) return reply.code(404).send({ error: "Paciente não encontrado." });
    const [aps, wl] = await Promise.all([db.appointment.findMany({ where: { patientId: id }, orderBy: { date: "desc" }, take: 15, include: { agenda: { include: { specialty: true, professional: true } } } }), db.waitlistEntry.findMany({ where: { patientId: id }, orderBy: { requestedAt: "desc" }, take: 10 })]);
    const specs = new Map((await db.specialty.findMany()).map((s) => [s.id, s.name])), procs = new Map((await db.procedure.findMany()).map((x) => [x.code, x.name]));
    return { ...p, photo: undefined, age: ageOf(p.birthDate), appointments: aps.map((a) => ({ id: a.id, date: a.date, time: a.time, status: a.status, specialty: a.agenda?.specialty.name ?? "—", professional: a.agenda?.professional.name ?? "—" })), waitlist: wl.map((w) => ({ id: w.id, kind: w.kind, destination: (w.specialtyId && specs.get(w.specialtyId)) || (w.procedureCode && procs.get(w.procedureCode)) || "—", status: w.status, situation: w.situation, priority: w.priority, requestedAt: w.requestedAt })) };
  });

  app.post("/verificar", async (req) => {
    const b = body.pick({ name: true, birthDate: true, motherName: true, cpf: true, cns: true, rg: true }).parse(req.body); return findDuplicates({ name: b.name, birthDate: day(b.birthDate), motherName: b.motherName, cpf: onlyDigits(b.cpf ?? "") || null, cns: onlyDigits(b.cns ?? "") || null, rg: b.rg ?? null });
  });

  app.post("/", async (req, reply) => {
    const b = body.parse(req.body); const cpf = onlyDigits(b.cpf ?? ""), cns = onlyDigits(b.cns ?? ""); const birthDate = day(b.birthDate);
    if (Number.isNaN(birthDate.getTime()) || birthDate.getTime() > Date.now()) return reply.code(422).send({ error: "Data de nascimento inválida." });
    if (cpf && !validCPF(cpf)) return reply.code(422).send({ error: "CPF inválido." }); if (cns && !validCns(cns)) return reply.code(422).send({ error: "CNS inválido." });
    if (!cpf && !cns) return reply.code(422).send({ error: "Informe o CPF ou o CNS do paciente." });
    const dup = await findDuplicates({ name: b.name, birthDate, motherName: b.motherName, cpf: cpf || null, cns: cns || null, rg: b.rg ?? null });
    if (dup.hard.length) return reply.code(409).send({ error: `Documento já cadastrado para ${dup.hard.map((h) => `${h.name} (${h.field})`).join(", ")}.`, duplicates: dup });
    if (dup.soft.length && !b.confirmDuplicate) return reply.code(409).send({ error: "Há cadastros parecidos (mesmo nome fonético e nascimento/mãe). Confirme se é outra pessoa.", duplicates: dup, needsConfirmation: true });
    const p = await db.patient.create({ data: { name: b.name.trim(), nameKey: phoneticKey(b.name), socialName: b.socialName || null, useSocial: !!b.socialName, birthDate, sex: b.sex, motherName: b.motherName.trim(), cpf: cpf || null, cns: cns || null, rg: b.rg || null, phone: onlyDigits(b.phone ?? "") || null, email: b.email || null, cep: onlyDigits(b.cep ?? "") || null, street: b.street || null, number: b.number || null, district: b.district || null, city: b.city || null, uf: b.uf?.toUpperCase() || null } });
    await audit({ user: req.user, entity: "Patient", entityId: p.id, action: "INSERT", after: { ...p, photo: undefined } }); return reply.code(201).send({ id: p.id });
  });

  app.put("/:id", async (req, reply) => {
    const { id } = req.params as { id: string }; const b = z.object({ phone: z.string().optional(), email: z.string().email("E-mail inválido.").optional().or(z.literal("")), cep: z.string().optional(), street: z.string().optional(), number: z.string().optional(), district: z.string().optional(), city: z.string().optional(), uf: z.string().max(2).optional(), socialName: z.string().optional(), observations: z.string().optional() }).parse(req.body);
    const before = await db.patient.findUnique({ where: { id } }); if (!before) return reply.code(404).send({ error: "Paciente não encontrado." });
    const data = { phone: onlyDigits(b.phone ?? "") || null, email: b.email || null, cep: onlyDigits(b.cep ?? "") || null, street: b.street || null, number: b.number || null, district: b.district || null, city: b.city || null, uf: b.uf?.toUpperCase() || null, socialName: b.socialName || null, useSocial: !!b.socialName, observations: b.observations || null };
    await db.patient.update({ where: { id }, data }); await audit({ user: req.user, entity: "Patient", entityId: id, action: "UPDATE", before: { ...before, photo: undefined }, after: data }); return { ok: true };
  });

  app.post("/:id/inativar", { preHandler: requireRoles(MANAGERS) }, async (req, reply) => {
    const { id } = req.params as { id: string }; const b = z.object({ reason: z.string().trim().min(3, "Informe o motivo da inativação.") }).parse(req.body); const p = await db.patient.findUnique({ where: { id } }); if (!p || !p.active) return reply.code(404).send({ error: "Paciente não encontrado ou já inativo." });
    const open = await db.appointment.count({ where: { patientId: id, status: { in: ["AGENDADO", "CONFIRMADO"] }, date: { gte: new Date() } } }); if (open) return reply.code(422).send({ error: `O paciente tem ${open} agendamento(s) futuro(s): cancele-os antes de inativar.` });
    await db.patient.update({ where: { id }, data: { active: false, inactiveAt: new Date(), inactiveReason: b.reason } }); await audit({ user: req.user, entity: "Patient", entityId: id, action: "UPDATE", before: { active: true }, after: { active: false, motivo: b.reason } }); return { ok: true };
  });
}
