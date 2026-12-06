import { db, getSettingNum } from "./db";
import { ageOf } from "./format";

export function slotTimes(start: string, n: number, step: number) {
  return Array.from({ length: n }, (_, i) => {
    const [h, m] = start.split(":").map(Number);
    const t = h * 60 + m + i * step;
    return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  });
}

/** Horários ocupados por agendamentos que ocupam mais de uma vaga consecutiva (span). */
export function coveredTimes(times: string[], aps: { time: string; span?: number | null }[]) {
  const out = new Set<string>();
  for (const x of aps) { const i = times.indexOf(x.time); if (i < 0) { out.add(x.time); continue; } for (let k = 0; k < Math.max(1, x.span ?? 1) && i + k < times.length; k++) out.add(times[i + k]); }
  return out;
}

export type RuleCheck = { blocks: string[]; warns: string[] };

/** Regras de agendamento: carência do procedimento, excesso de marcações na especialidade e cota/limite de gastos. */
export async function checkBookingRules(patientId: string, specialtyId: string | null, procedureCode: string | null, date: Date): Promise<RuleCheck> {
  const out: RuleCheck = { blocks: [], warns: [] };
  if (procedureCode) {
    const proc = await db.procedure.findUnique({ where: { code: procedureCode } });
    if (proc && proc.carenceDays > 0) {
      const since = new Date(date.getTime() - proc.carenceDays * 86_400_000);
      const last = await db.appointment.findFirst({ where: { patientId, procedureCode, status: { in: ["AGENDADO", "CONFIRMADO", "ATENDIDO"] }, date: { gte: since, lte: date } } });
      if (last) out.blocks.push(`Carência de ${proc.carenceDays} dias para "${proc.name}": já existe agendamento/atendimento em ${last.date.toLocaleDateString("pt-BR")}.`);
    }
  }
  if (specialtyId) {
    const since = new Date(date.getTime() - 30 * 86_400_000);
    const n = await db.appointment.count({ where: { patientId, specialtyId, status: { in: ["AGENDADO", "CONFIRMADO", "ATENDIDO"] }, date: { gte: since } } });
    if (n >= 2) out.warns.push(`Marcação excessiva: o paciente já tem ${n} consulta(s) nesta especialidade nos últimos 30 dias.`);
    const q = await db.quota.findFirst({ where: { specialtyId, month: date.toISOString().slice(0, 7) } });
    if (q && q.usedQty >= q.limitQty) out.blocks.push(`Cota mensal da especialidade esgotada (${q.usedQty}/${q.limitQty}). Solicite cota adicional à regulação.`);
    else if (q && q.usedQty >= q.limitQty * 0.9) out.warns.push(`Cota mensal próxima do limite (${q.usedQty}/${q.limitQty}).`);
  }
  return out;
}

/** Ordem de prioridade na fila: prioridade clínica (1 = máxima) com bônus para idade configurável. */
export async function priorityScore(priority: number, birthDate: Date, requestedAt: Date) {
  const rule = await getSettingNum("waitlist.ageRule", 60);
  const aged = ageOf(birthDate) >= rule ? 0.5 : 0;
  const waitDays = (Date.now() - requestedAt.getTime()) / 86_400_000;
  return priority - aged - Math.min(waitDays / 400, 0.4);
}

export const PRIORITY: Record<number, { label: string; tone: "warn" | "default" | "info" | "mute" }> = {
  1: { label: "1 · Urgência", tone: "warn" }, 2: { label: "2 · Prioritário", tone: "default" }, 3: { label: "3 · Rotina", tone: "info" }, 4: { label: "4 · Eletivo", tone: "mute" },
};

export async function autoCancelNoShows() {
  const days = await getSettingNum("noshow.autoCancelDays", 3);
  const limit = new Date(Date.now() - days * 86_400_000);
  const r = await db.appointment.updateMany({ where: { status: { in: ["AGENDADO", "CONFIRMADO"] }, date: { lt: limit } }, data: { status: "CANCELADO", notes: "Cancelamento automático: não compareceu" } });
  const f = await db.appointment.updateMany({ where: { status: "FALTOU", date: { lt: limit } }, data: { status: "CANCELADO" } });
  return r.count + f.count;
}
