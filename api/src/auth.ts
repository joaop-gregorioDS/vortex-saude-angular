import type { FastifyReply, FastifyRequest } from "fastify";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./lib/db";
import { audit } from "./lib/audit";

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) throw new Error("Defina JWT_SECRET para executar em produção.");
const key = new TextEncoder().encode(process.env.JWT_SECRET ?? "dev-only-secret");
export type AuthUser = { id: string; name: string; role: string; unitId: string | null };
declare module "fastify" { interface FastifyRequest { user: AuthUser } }

/** Perfis com acesso a cada módulo da API. */
export const MODULE_ROLES = {
  agenda: ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO", "DENTISTA", "RECEPCAO", "REGULADOR"],
  farmacia: ["ADMIN", "GESTOR", "FARMACEUTICO"],
  pacientes: ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO", "DENTISTA", "RECEPCAO", "REGULADOR"],
  pronto: ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO", "RECEPCAO"],
  regulacao: ["ADMIN", "GESTOR", "REGULADOR", "RECEPCAO", "MEDICO", "ENFERMEIRO"],
  dashboards: ["ADMIN", "GESTOR", "REGULADOR", "FARMACEUTICO", "MEDICO", "ENFERMEIRO"],
} as const;
export type ModuleKey = keyof typeof MODULE_ROLES;
export const MANAGERS = ["ADMIN", "GESTOR", "REGULADOR"];
export const PHARMACY_MANAGERS = ["ADMIN", "GESTOR", "FARMACEUTICO"];

const MAX_ATTEMPTS = 5, LOCK_MIN = 5;
export async function login(username: string, password: string) {
  const u = await db.user.findUnique({ where: { username: username.trim().toLowerCase() } });
  if (!u || !u.active) return { ok: false as const, status: 401, error: "Usuário ou senha inválidos." };
  if (u.lockedUntil && u.lockedUntil.getTime() > Date.now()) return { ok: false as const, status: 423, error: `Conta bloqueada por tentativas inválidas. Tente novamente após ${u.lockedUntil.toLocaleTimeString("pt-BR")}.` };
  if (!(await bcrypt.compare(password, u.passwordHash))) {
    const n = u.failedAttempts + 1; await db.user.update({ where: { id: u.id }, data: n >= MAX_ATTEMPTS ? { failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MIN * 60_000) } : { failedAttempts: n } });
    await audit({ user: { id: u.id, name: u.name }, entity: "User", entityId: u.id, action: "SECURITY", after: { evento: "Senha inválida", tentativa: n } });
    return { ok: false as const, status: 401, error: n >= MAX_ATTEMPTS ? `Conta bloqueada por ${LOCK_MIN} minutos.` : "Usuário ou senha inválidos." };
  }
  await db.user.update({ where: { id: u.id }, data: { failedAttempts: 0, lockedUntil: null } }); await audit({ user: { id: u.id, name: u.name }, entity: "User", entityId: u.id, action: "LOGIN" });
  const user: AuthUser = { id: u.id, name: u.name, role: u.role, unitId: u.unitId };
  const token = await new SignJWT({ ...user }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("8h").sign(key);
  return { ok: true as const, token, user };
}

async function authenticate(req: FastifyRequest, reply: FastifyReply) {
  const h = req.headers.authorization; if (!h?.startsWith("Bearer ")) return reply.code(401).send({ error: "Sessão ausente. Faça login." });
  try { const { payload } = await jwtVerify(h.slice(7), key); const u = await db.user.findUnique({ where: { id: String(payload.id) } }); if (!u || !u.active) return reply.code(401).send({ error: "Usuário inativo." }); req.user = { id: u.id, name: u.name, role: u.role, unitId: u.unitId }; }
  catch { return reply.code(401).send({ error: "Sessão expirada. Faça login novamente." }); }
}
/** preHandler: exige sessão válida e, opcionalmente, acesso ao módulo. */
export const guard = (module?: ModuleKey) => async (req: FastifyRequest, reply: FastifyReply) => {
  const r = await authenticate(req, reply); if (r) return r;
  if (module && !(MODULE_ROLES[module] as readonly string[]).includes(req.user.role)) return reply.code(403).send({ error: "Seu perfil não tem acesso a este módulo." });
};
/** Exige um dos perfis informados (operações de gestão). */
export const requireRoles = (roles: string[]) => async (req: FastifyRequest, reply: FastifyReply) => { if (!roles.includes(req.user.role)) return reply.code(403).send({ error: "Operação restrita a perfis de gestão." }); };
