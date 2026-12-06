import Fastify from "fastify";
import cors from "@fastify/cors";
import { ZodError } from "zod";
import { db } from "./lib/db";
import { guard, login, MODULE_ROLES } from "./auth";
import { refRoutes } from "./routes/ref";
import { agendaRoutes } from "./routes/agenda";
import { farmaciaRoutes } from "./routes/farmacia";
import { dashboardRoutes } from "./routes/dashboards";
import { pacienteRoutes } from "./routes/pacientes";
import { regulacaoRoutes } from "./routes/regulacao";
import { prontoRoutes, painelRoutes } from "./routes/pronto";
import { z } from "zod";

/** Métodos que não alteram dados. O login (POST) é permitido no modo somente leitura. */
const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);
/** POSTs que só consultam (validações em tempo real dos formulários) e o login. */
const READ_ONLY_POSTS = ["/api/auth/login", "/api/agenda/validate", "/api/pacientes/verificar"];

export function buildApp(opts: { readOnly?: boolean } = {}) {
  const readOnly = opts.readOnly ?? process.env.READ_ONLY === "true";
  const app = Fastify({ logger: false });
  app.addHook("onRequest", async (req, reply) => { if (readOnly && !SAFE.has(req.method) && !READ_ONLY_POSTS.some((u) => req.url === u || req.url.startsWith(u + "?"))) return reply.code(403).send({ error: "Ambiente de demonstração somente leitura: alterações estão desativadas.", readOnly: true }); });
  const origins = (process.env.CORS_ORIGIN ?? "http://localhost:4200,http://127.0.0.1:4200").split(",").map((o) => o.trim()).filter(Boolean);
  app.register(cors, { origin: origins, methods: ["GET", "POST", "PUT", "PATCH", "DELETE"] });
  app.addHook("onSend", async (_req, reply) => { reply.header("X-Content-Type-Options", "nosniff"); reply.header("X-Frame-Options", "DENY"); reply.header("Referrer-Policy", "no-referrer"); reply.header("Cache-Control", "no-store"); });
  app.setErrorHandler((err: Error & { statusCode?: number }, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: err.issues.map((i) => `${i.path.join(".") || "corpo"}: ${i.message}`).join("; ") });
    const code = err.statusCode && err.statusCode < 500 ? err.statusCode : 500; if (code === 500) console.error(err);
    return reply.code(code).send({ error: code === 500 ? "Erro interno do servidor." : err.message });
  });
  app.get("/api/health", async () => ({ ok: true, readOnly, at: new Date().toISOString() }));
  app.post("/api/auth/login", async (req, reply) => {
    const b = z.object({ username: z.string().min(1), password: z.string().min(1) }).parse(req.body); const r = await login(b.username, b.password);
    if (!r.ok) return reply.code(r.status).send({ error: r.error }); const modules = Object.entries(MODULE_ROLES).filter(([, roles]) => (roles as readonly string[]).includes(r.user.role)).map(([m]) => m); return { token: r.token, user: r.user, modules };
  });
  app.get("/api/auth/me", { preHandler: guard() }, async (req) => { const modules = Object.entries(MODULE_ROLES).filter(([, roles]) => (roles as readonly string[]).includes(req.user.role)).map(([m]) => m); const unit = req.user.unitId ? await db.unit.findUnique({ where: { id: req.user.unitId } }) : null; return { user: req.user, unit: unit?.name ?? null, modules }; });
  app.register(refRoutes, { prefix: "/api" });
  app.register(agendaRoutes, { prefix: "/api/agenda" });
  app.register(farmaciaRoutes, { prefix: "/api/farmacia" });
  app.register(dashboardRoutes, { prefix: "/api/dashboards" });
  app.register(pacienteRoutes, { prefix: "/api/pacientes" });
  app.register(regulacaoRoutes, { prefix: "/api/regulacao" });
  app.register(prontoRoutes, { prefix: "/api/pronto" });
  app.register(painelRoutes, { prefix: "/api/painel" });
  return app;
}

if (process.argv[1] && /server\.ts$/.test(process.argv[1].replace(/\\/g, "/"))) {
  const port = Number(process.env.PORT ?? 3333);
  buildApp().listen({ port, host: "0.0.0.0" }).then(() => console.log(`Vortex Saúde API em http://localhost:${port}`));
}
