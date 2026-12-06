import { db } from "./db";
import { ageOf } from "./format";

export type Prod = {
  encounterId: string; date: Date; unitId: string | null; unitName: string; cnes: string; professional: string; cbo: string; cns: string | null;
  patientId: string; patient: string; cnsPatient: string | null; sex: string; age: number; code: string; procName: string; value: number;
};

/** Produção ambulatorial da competência (AAAA-MM): atendimentos finalizados com procedimento SIGTAP. */
export async function collectProduction(comp: string): Promise<Prod[]> {
  const [y, m] = comp.split("-").map(Number);
  const from = new Date(y, m - 1, 1), to = new Date(y, m, 1);
  const [encs, procs, units, profs] = await Promise.all([
    db.encounter.findMany({ where: { status: "FINALIZADO", endedAt: { gte: from, lt: to } }, include: { patient: true, procedures: true } }),
    db.procedure.findMany(), db.unit.findMany(), db.professional.findMany(),
  ]);
  const pm = new Map(procs.map((p) => [p.code, p])), um = new Map(units.map((u) => [u.id, u])), prm = new Map(profs.map((p) => [p.id, p]));
  const out: Prod[] = [];
  for (const e of encs) {
    const pr = e.professionalId ? prm.get(e.professionalId) : undefined, un = e.unitId ? um.get(e.unitId) : undefined;
    // procedimento principal + demais procedimentos registrados no atendimento (cada unidade executada gera uma linha de produção)
    const codes = [...(e.procedureCode ? [e.procedureCode] : []), ...e.procedures.filter((p) => p.code !== e.procedureCode).flatMap((p) => Array.from({ length: p.qty }, () => p.code))];
    for (const code of codes) { const proc = pm.get(code); out.push({ encounterId: e.id, date: e.endedAt!, unitId: e.unitId, unitName: un?.name ?? "—", cnes: un?.cnes ?? "", professional: e.professionalName ?? "—", cbo: pr?.cbo ?? "", cns: null, patientId: e.patientId, patient: e.patient.name, cnsPatient: e.patient.cns, sex: e.patient.sex, age: ageOf(e.patient.birthDate), code, procName: proc?.name ?? "", value: proc?.value ?? 0 }); }
  }
  return out;
}

export function inconformities(rows: Prod[]) {
  const out: { unit: string; professional: string; type: string; patient: string; encounterId: string }[] = [];
  for (const r of rows) {
    if (!r.cnsPatient) out.push({ unit: r.unitName, professional: r.professional, type: "Paciente sem CNS", patient: r.patient, encounterId: r.encounterId });
    if (!r.cbo) out.push({ unit: r.unitName, professional: r.professional, type: "Profissional sem CBO", patient: r.patient, encounterId: r.encounterId });
    if (!r.cnes) out.push({ unit: r.unitName, professional: r.professional, type: "Unidade sem CNES", patient: r.patient, encounterId: r.encounterId });
  }
  return out;
}

const pad = (v: string | number, n: number, ch = " ", left = false) => (left ? String(v).padStart(n, ch) : String(v).padEnd(n, ch)).slice(0, n);

/** BPA-C (consolidado) e BPA-I (individualizado). Layout ILUSTRATIVO inspirado no BPA Magnético — validar no aplicativo oficial. */
export function buildBpa(rows: Prod[], comp: string, tipo: "C" | "I") {
  const c = comp.replace("-", "");
  const body: string[] = [];
  if (tipo === "C") {
    const g = new Map<string, number>();
    for (const r of rows) { const k = [r.cnes, r.cbo, r.code, String(r.age).padStart(3, "0")].join("|"); g.set(k, (g.get(k) ?? 0) + 1); }
    let seq = 0;
    for (const [k, qty] of g) { const [cnes, cbo, code, age] = k.split("|"); seq++; body.push(`02${pad(cnes, 7, "0", true)}${c}${pad(cbo, 6, "0", true)}${pad(Math.ceil(seq / 20), 3, "0", true)}${pad(((seq - 1) % 20) + 1, 2, "0", true)}${pad(code, 10)}${age}${pad(qty, 6, "0", true)}BPA`); }
  } else {
    rows.forEach((r, i) => body.push(`03${pad(r.cnes, 7, "0", true)}${c}${pad(r.cbo, 6, "0", true)}${pad(Math.ceil((i + 1) / 99), 3, "0", true)}${pad((i % 99) + 1, 2, "0", true)}${pad(r.code, 10)}${pad(r.cnsPatient ?? "", 15)}${pad(r.sex, 1)}${pad(r.patient, 30)}${pad(r.date.toISOString().slice(0, 10).replace(/-/g, ""), 8)}${pad(1, 6, "0", true)}BPA`));
  }
  const header = `01#BPA#${c}${pad(body.length, 6, "0", true)}${pad(Math.max(1, Math.ceil(body.length / 20)), 6, "0", true)}${pad("1111", 4)}${pad("SECRETARIA MUNICIPAL DE SAUDE", 30)}${pad("SMS", 6)}${pad("76995430000152", 14)}${pad("SECRETARIA ESTADUAL DE SAUDE PR", 40)}M${pad("v0.1-demo", 10)}`;
  return [header, ...body].join("\r\n") + "\r\n";
}

/** Ficha de Atendimento Individual (e-SUS APS/CDS) — XML ILUSTRATIVO; o envio real usa o formato Thrift do e-SUS. */
export function buildCds(rows: Prod[]) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<fichasAtendimentoIndividual simulado="true">\n${rows.map((r) => `  <ficha><cnes>${r.cnes}</cnes><cboProfissional>${r.cbo}</cboProfissional><dataAtendimento>${r.date.toISOString().slice(0, 10)}</dataAtendimento><cnsCidadao>${esc(r.cnsPatient ?? "")}</cnsCidadao><procedimento>${r.code}</procedimento></ficha>`).join("\n")}\n</fichasAtendimentoIndividual>\n`;
}
