import { db } from "./db";

type Json = Record<string, unknown> | null | undefined;
const ser = (v: Json) => (v ? JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? x.toString() : x)) : null);

/** Trilha de auditoria: operador, operação, data/hora e espelho antes/depois (fiel à estrutura do registro no momento do evento). */
export async function audit(opts: {
  user?: { id: string; name: string } | null;
  entity: string;
  entityId?: string | null;
  action: "INSERT" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT" | "SECURITY" | "EXPORT" | "OTHER";
  before?: Json;
  after?: Json;
}) {
  await db.auditLog.create({
    data: {
      userId: opts.user?.id ?? null,
      userName: opts.user?.name ?? null,
      entity: opts.entity,
      entityId: opts.entityId ?? null,
      action: opts.action,
      before: ser(opts.before),
      after: ser(opts.after),
    },
  });
}
