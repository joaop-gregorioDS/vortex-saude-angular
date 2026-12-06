import { db } from "./db";
import { phoneticKey } from "./phonetic";
import { onlyDigits } from "./format";

export type PatientInput = { name: string; birthDate: Date; motherName: string; cpf?: string | null; rg?: string | null; cns?: string | null };

export type DupResult = {
  hard: { id: string; name: string; field: string }[]; // documento já usado em outro cadastro ativo (bloqueia)
  soft: { id: string; name: string; birthDate: Date; motherName: string; cpf: string | null; cns: string | null }[]; // nome fonético + nascimento + mãe (alerta)
};

/** Consistência de duplicidades: documentos repetidos bloqueiam; nome fonético + nascimento + mãe alertam. */
export async function findDuplicates(p: PatientInput, excludeId?: string): Promise<DupResult> {
  const hard: DupResult["hard"] = [];
  const base = { active: true, ...(excludeId ? { id: { not: excludeId } } : {}) };
  for (const [field, val] of [["CPF", p.cpf], ["RG", p.rg], ["CNS", p.cns]] as const) {
    const v = onlyDigits(val ?? "") || (val ?? "").trim();
    if (!v) continue;
    const col = field.toLowerCase() as "cpf" | "rg" | "cns";
    const hit = await db.patient.findFirst({ where: { ...base, [col]: val } });
    if (hit) hard.push({ id: hit.id, name: hit.name, field });
  }
  const key = phoneticKey(p.name);
  const mKey = phoneticKey(p.motherName);
  const sameKey = await db.patient.findMany({ where: { ...base, nameKey: key } });
  const soft = sameKey.filter((x) => {
    const sameBirth = x.birthDate.toISOString().slice(0, 10) === p.birthDate.toISOString().slice(0, 10);
    return sameBirth || phoneticKey(x.motherName) === mKey;
  });
  return { hard, soft: soft.map((x) => ({ id: x.id, name: x.name, birthDate: x.birthDate, motherName: x.motherName, cpf: x.cpf, cns: x.cns })) };
}

/** Agrupa candidatos a unificação automática (mesmo nome fonético + nascimento + mãe, ou mesmo CPF). */
export async function duplicateGroups() {
  const all = await db.patient.findMany({ where: { active: true }, orderBy: { updatedAt: "desc" } });
  const groups = new Map<string, typeof all>();
  for (const p of all) {
    const k = `${p.nameKey}|${p.birthDate.toISOString().slice(0, 10)}|${phoneticKey(p.motherName)}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  return [...groups.values()].filter((g) => g.length > 1);
}

type P = Awaited<ReturnType<typeof db.patient.findMany>>[number];
/** Regras pré-configuradas de unificação automática (edital – Configurações Gerais). */
export function autoUnifyDecision(a: P, b: P): { action: "MERGE" | "SKIP"; keep?: P; remove?: P; reason: string } {
  const a7 = a.cns?.startsWith("7"), b7 = b.cns?.startsWith("7");
  if (a.name === b.name && a.birthDate.getTime() === b.birthDate.getTime() && a7 && b7 && a.cpf && b.cpf && a.cpf !== b.cpf)
    return { action: "SKIP", reason: "Mesmo nome e nascimento, ambos CNS iniciam com 7 e CPFs divergentes: não unificar." };
  if (a7 !== b7 && (a7 || b7)) { const keep = a7 ? a : b; return { action: "MERGE", keep, remove: keep === a ? b : a, reason: "Mantido o cadastro cujo CNS inicia com 7." }; }
  if (a.cpf && a.cpf === b.cpf && a.cns && a.cns === b.cns) { const keep = a.updatedAt >= b.updatedAt ? a : b; return { action: "MERGE", keep, remove: keep === a ? b : a, reason: "CPF e CNS iguais: mantido o de alteração mais recente." }; }
  return { action: "SKIP", reason: "Sem regra automática aplicável; requer unificação manual." };
}
