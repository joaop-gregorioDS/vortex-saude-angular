import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { guard } from "../auth";
import { DASH_GROUPS, chartsFor, dashesFor, menuGroups } from "../lib/chartCatalog";
import { runSpec } from "../lib/chartEngine";

const day = (v: string) => new Date(`${v}T12:00:00`);

/** Dashboards: o motor de gráficos declarativo (fonte, agrupamento, medidas) executado no servidor, com permissão por perfil. */
export async function dashboardRoutes(app: FastifyInstance) {
  app.addHook("preHandler", guard("dashboards"));
  app.get("/", async (req) => { const ids = await dashesFor(req.user); const groups = menuGroups(ids); const counts: Record<string, number> = {}; for (const d of DASH_GROUPS) if (ids.includes(d.id)) counts[d.id] = (await chartsFor(req.user, d.id)).length; return { dashboards: DASH_GROUPS.filter((d) => ids.includes(d.id)).map((d) => ({ id: d.id, title: d.title, menu: d.menu, charts: counts[d.id] })), groups }; });
  app.get("/:id/charts", async (req, reply) => {
    const { id } = req.params as { id: string }; if (!(await dashesFor(req.user)).includes(id)) return reply.code(403).send({ error: "Seu perfil não tem acesso a este dashboard." });
    const q = z.object({ from: z.string().optional(), to: z.string().optional(), unitId: z.string().optional(), specialtyId: z.string().optional() }).parse(req.query);
    const to = q.to ? day(q.to) : new Date(), from = q.from ? day(q.from) : new Date(to.getTime() - 90 * 86_400_000); if (from.getTime() > to.getTime()) return reply.code(422).send({ error: "Período inválido: a data inicial é posterior à final." });
    const specs = await chartsFor(req.user, id); const out = [];
    for (const s of specs) { try { out.push(await runSpec(s, { from, to, unitId: q.unitId, specialtyId: q.specialtyId })); } catch (e) { out.push({ id: s.id, title: s.title, error: (e as Error).message }); } }
    return { id, title: DASH_GROUPS.find((d) => d.id === id)?.title ?? id, from, to, charts: out };
  });
}
