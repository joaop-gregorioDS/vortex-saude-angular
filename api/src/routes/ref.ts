import type { FastifyInstance } from "fastify";
import { db } from "../lib/db";
import { guard } from "../auth";

/** Dados de referência para os formulários (unidades, especialidades, profissionais, procedimentos) e busca de pacientes. */
export async function refRoutes(app: FastifyInstance) {
  app.get("/ref", { preHandler: guard() }, async () => {
    const [units, specialties, professionals, procedures] = await Promise.all([db.unit.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, type: true } }), db.specialty.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }), db.professional.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, specialtyId: true, unitId: true } }), db.procedure.findMany({ orderBy: { name: "asc" }, select: { code: true, name: true, kind: true, value: true } })]);
    return { units, specialties, professionals, procedures };
  });
  app.get("/patients", { preHandler: guard() }, async (req) => {
    const q = String((req.query as { q?: string }).q ?? "").trim(); if (q.length < 2) return [];
    const digits = q.replace(/\D/g, "");
    return db.patient.findMany({ where: { active: true, OR: [{ name: { contains: q } }, ...(digits.length >= 3 ? [{ cpf: { contains: digits } }, { cns: { contains: digits } }] : [])] }, take: 15, orderBy: { name: "asc" }, select: { id: true, name: true, birthDate: true, sex: true, cpf: true, cns: true } });
  });
}
