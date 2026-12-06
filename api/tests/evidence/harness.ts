import { strict as assert } from "node:assert";

export type Result = { key: string; title: string; reqs: number[]; ok: boolean; error?: string };
const results: Result[] = [];

/** Registra uma evidência: se a função não lançar erro, os requisitos listados passam a contar como FUNCIONAL. */
export async function evidence(key: string, title: string, reqs: number[], fn: () => Promise<void> | void) {
  try { await fn(); results.push({ key, title, reqs, ok: true }); console.log(`  ok   ${key} (${reqs.length} req.)`); }
  catch (e) {
    const err = e as Error; const line = (err.stack ?? "").split("\n").find((l) => /evidence[\\/]\w+\.ts/.test(l))?.trim() ?? "";
    const error = `${err.message.split("\n").slice(0, 6).join(" | ")} @ ${line}`;
    results.push({ key, title, reqs, ok: false, error }); console.log(`  FALHA ${key}: ${error}`);
  }
}
export const getResults = () => results;
export { assert };
