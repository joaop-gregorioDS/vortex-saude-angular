import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { genCPF } from "./lib/format";
import { ensureSituations } from "./lib/waitlistCore";

/** Dados 100% fictícios (município, unidades, pessoas e estoques inventados) para demonstração. */
const db = new PrismaClient();
export const PASSWORD = "Demo@2026";
let seed = 20260101; const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
const noon = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return noon(d); };

async function main() {
  const tables = ["panelCall", "encounter", "waitlistStage", "waitlistEntry", "stockMovement", "stockLot", "appointmentEvent", "appointment", "slotRule", "agendaReserve", "agendaBlock", "agenda", "holiday", "item", "patient", "professional", "specialty", "session", "user", "unit", "procedure", "reserveReason", "visitReason", "costCenter", "setting"] as const;
  for (const t of tables) await (db[t] as unknown as { deleteMany: () => Promise<unknown> }).deleteMany();

  const mkUnit = (name: string, type: string, cnes: string, population?: number) => db.unit.create({ data: { name, type, cnes, population } });
  const U = { ubs1: await mkUnit("UBS Centro", "UBS", "0000101", 4200), ubs2: await mkUnit("UBS Jardim das Flores", "UBS", "0000102", 3100), pa: await mkUnit("Pronto Atendimento Municipal", "PA", "0000103"), farm: await mkUnit("Farmácia Central", "FARMACIA", "0000104"), almox: await mkUnit("Almoxarifado Central", "ALMOXARIFADO", "0000105"), cent: await mkUnit("Central de Agendamentos", "ADMIN", "0000106") };

  const hash = await bcrypt.hash(PASSWORD, 10);
  const users: [string, string, string, string][] = [["admin", "Ana Administradora", "ADMIN", U.cent.id], ["gestor", "Gustavo Gestor", "GESTOR", U.cent.id], ["recepcao", "Rita Recepção", "RECEPCAO", U.ubs1.id], ["regulador", "Dr. Renato Regulador", "REGULADOR", U.cent.id], ["farmaceutico", "Fabiana Farmacêutica", "FARMACEUTICO", U.farm.id], ["medico", "Dra. Marta Médica", "MEDICO", U.ubs1.id], ["enfermeiro", "Enf. Eduardo Enfermeiro", "ENFERMEIRO", U.pa.id]];
  for (const [i, [username, name, role, unitId]] of users.entries()) await db.user.create({ data: { username, name, role, unitId, passwordHash: hash, cpf: genCPF(i + 7), email: `${username}@vortex.demo` } });

  const specs = await Promise.all([["Clínica Geral", "225125"], ["Pediatria", "225124"], ["Cardiologia", "225120"], ["Ginecologia", "225250"], ["Nutrição", "223710"], ["Psicologia", "251510"], ["Ortopedia", "225270"]].map(([name, cbo]) => db.specialty.create({ data: { name, cbo, carenciaDays: 30, validityDays: 30 } })));
  const profNames = ["Dr. Paulo Almeida", "Dra. Helena Costa", "Dr. Marcos Pinto", "Dra. Beatriz Lima", "Nut. Carla Souza", "Psi. Daniel Rocha", "Dr. Eduardo Freitas", "Dra. Sofia Ribeiro"];
  const profs = []; for (const [i, name] of profNames.entries()) profs.push(await db.professional.create({ data: { name, specialtyId: specs[i % specs.length].id, unitId: i % 2 ? U.ubs2.id : U.ubs1.id, cbo: specs[i % specs.length].cbo, council: `CRM-XX ${1000 + i}` } }));

  const first = ["Maria", "José", "Ana", "João", "Antônio", "Francisca", "Carlos", "Luiza", "Pedro", "Mariana", "Lucas", "Juliana", "Marcos", "Patrícia", "Rafael", "Camila", "Bruno", "Aline", "Felipe", "Vanessa"], last = ["Silva", "Santos", "Oliveira", "Souza", "Pereira", "Lima", "Carvalho", "Ferreira", "Rodrigues", "Almeida", "Nascimento", "Araújo", "Ribeiro", "Martins", "Barbosa"];
  const pats = []; for (let i = 0; i < 80; i++) { const name = `${pick(first)} ${pick(last)} ${pick(last)}`; pats.push(await db.patient.create({ data: { name: `${name}`, nameKey: `${name}${i}`.toUpperCase().replace(/\s/g, ""), birthDate: new Date(1940 + Math.floor(rand() * 75), Math.floor(rand() * 12), 1 + Math.floor(rand() * 27)), sex: rand() > 0.5 ? "F" : "M", motherName: `${pick(first)} ${pick(last)}`, cpf: genCPF(100 + i), city: "Município Exemplo", phone: `4499${String(1000000 + i * 137).slice(0, 7)}` } })); }

  for (const [code, name, kind, value] of [["0301010072", "Consulta médica em atenção básica", "CONSULTA", 10], ["0202020380", "Hemograma completo", "EXAME", 4.11], ["0202010473", "Glicemia", "EXAME", 1.85], ["0202010295", "Colesterol total", "EXAME", 1.85], ["0204030153", "Mamografia bilateral", "EXAME", 45], ["0211020036", "Eletrocardiograma", "EXAME", 5.15], ["0401010023", "Curativo", "PROCEDIMENTO", 2.4]] as const) await db.procedure.create({ data: { code, name, kind, value } });
  for (const [m, d, description] of [[1, 1, "Confraternização Universal"], [4, 21, "Tiradentes"], [5, 1, "Dia do Trabalho"], [9, 7, "Independência"], [10, 12, "Nossa Senhora Aparecida"], [11, 2, "Finados"], [11, 15, "Proclamação da República"], [12, 25, "Natal"]] as const) await db.holiday.create({ data: { month: m, day: d, description, scope: "AMBOS" } });
  await db.reserveReason.createMany({ data: [{ name: "Reserva técnica", color: "#E11D48" }, { name: "Gestantes", color: "#0EA5E9" }, { name: "Idosos", color: "#16A34A" }] });
  await db.visitReason.createMany({ data: [{ name: "Primeira consulta" }, { name: "Retorno de exame" }, { name: "Acompanhamento crônico" }] });

  // agendas: 120 dias passados e 21 futuros, dias úteis, com ocupação variável
  const statusPast = ["ATENDIDO", "ATENDIDO", "ATENDIDO", "FALTOU", "CANCELADO"] as const; let proto = 0;
  for (let off = -120; off <= 21; off++) {
    const date = addDays(off); if ([0, 6].includes(date.getDay())) continue;
    for (const [pi, p] of profs.entries()) {
      if ((off + pi) % 3 === 2) continue; const a = await db.agenda.create({ data: { professionalId: p.id, specialtyId: p.specialtyId!, unitId: p.unitId!, date, startTime: "08:00", intervalMin: 20, slots: 12, reserved: 1, room: `Sala ${1 + (pi % 3)}`, status: "ATIVA" } });
      const used = Math.floor(rand() * 11); const times = Array.from({ length: 12 }, (_, k) => { const m = 8 * 60 + k * 20; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }).slice(0, 11).sort(() => rand() - 0.5).slice(0, used);
      for (const time of times) { const pat = pick(pats); proto++; await db.appointment.create({ data: { agendaId: a.id, patientId: pat.id, unitId: a.unitId, specialtyId: a.specialtyId, procedureCode: "0301010072", kind: "CONSULTA", date, time, status: off < 0 ? pick(statusPast) : "AGENDADO", priority: 3, notes: `PROTO-${String(proto).padStart(6, "0")}`, originUnitId: pick([U.ubs1.id, U.ubs2.id]) } }); }
    }
  }

  // pronto atendimento: histórico finalizado (90 dias) para os indicadores clínicos e uma fila de hoje
  const cids = ["I10", "E11", "J06.9", "J11", "R51", "R50.9", "A09", "M54.5", "N39.0", "K29.7"];
  for (let i = 0; i < 260; i++) {
    const at = addDays(-Math.floor(rand() * 90)); at.setHours(7 + Math.floor(rand() * 12), Math.floor(rand() * 60)); const risk = 1 + Math.floor(rand() * 5); const wait = 5 + Math.floor(rand() * 90);
    await db.encounter.create({ data: { patientId: pick(pats).id, type: rand() > 0.35 ? "PA" : "CONSULTA", unitId: U.pa.id, status: "FINALIZADO", arrivedAt: at, startedAt: new Date(at.getTime() + wait * 60_000), endedAt: new Date(at.getTime() + (wait + 10 + Math.floor(rand() * 30)) * 60_000), riskLevel: risk, cid: pick(cids), professionalName: pick(profNames), complaint: pick(["Febre", "Dor de cabeça", "Dor abdominal", "Tosse", "Pressão alta", "Dor lombar"]) } });
  }
  const queue: [number | null, number, string][] = [[null, 4, "Dor de garganta"], [3, 75, "Febre há 2 dias"], [2, 14, "Dor torácica"], [4, 80, "Torção no tornozelo"], [null, 12, "Tontura"]];
  for (const [risk, ago, complaint] of queue) await db.encounter.create({ data: { patientId: pick(pats).id, type: "PA", unitId: U.pa.id, status: risk ? "TRIAGEM" : "AGUARDANDO", arrivedAt: new Date(Date.now() - ago * 60_000), riskLevel: risk, complaint, triagedAt: risk ? new Date(Date.now() - (ago - 3) * 60_000) : null, vitals: risk ? JSON.stringify({ pa: "130x85", fc: "88", temp: "37.8", sat: "97", dor: "4" }) : null } });
  await ensureSituations();
  // listas de espera (consultas e exames) com etapas, para os dashboards de regulação
  const situ = ["Solicitada", "Em análise", "Regulada", "Agendada"] as const;
  for (let i = 0; i < 90; i++) {
    const exam = i % 3 === 0; const at = addDays(-Math.floor(rand() * 110)); const st = pick(["AGUARDANDO", "AGUARDANDO", "AGUARDANDO", "AGENDADO", "CANCELADO"] as const); const nSt = 1 + Math.floor(rand() * 3);
    const e = await db.waitlistEntry.create({ data: { patientId: pick(pats).id, specialtyId: exam ? null : pick(specs).id, procedureCode: exam ? pick(["0202020380", "0202010473", "0204030153", "0211020036"]) : null, kind: exam ? "EXAME" : "CONSULTA", priority: 1 + Math.floor(rand() * 4), status: st, originUnit: pick([U.ubs1.id, U.ubs2.id]), requestedAt: at, situation: situ[Math.min(nSt - 1, 3)], updatedAt: addDays(-Math.floor(rand() * 5)) } });
    for (let k = 0; k < nSt; k++) await db.waitlistStage.create({ data: { entryId: e.id, situation: situ[k], at: new Date(at.getTime() + k * (1 + Math.floor(rand() * 6)) * 86_400_000), responsible: "Ana Administradora", priority: e.priority } });
  }

  // farmácia: itens, lotes e consumo dos últimos 60 dias
  const items: [string, string, string | null, string | null, number, boolean, string | null][] = [["Dipirona 500 mg", "Analgésicos", "dipirona", null, 200, false, null], ["Paracetamol 750 mg", "Analgésicos", "paracetamol", null, 200, false, null], ["Amoxicilina 500 mg", "Antibióticos", "amoxicilina", null, 150, false, null], ["Losartana 50 mg", "Anti-hipertensivos", "losartana", null, 300, false, null], ["Metformina 850 mg", "Antidiabéticos", "metformina", null, 300, false, null], ["Omeprazol 20 mg", "Gastroprotetores", "omeprazol", null, 120, false, null], ["Insulina NPH", "Antidiabéticos", "insulina", null, 40, false, null], ["Gaze estéril", "Materiais", null, null, 100, false, null], ["Seringa 5 mL", "Materiais", null, null, 100, false, null], ["Morfina 10 mg", "Controlados", "morfina", "A1", 20, true, "A1"], ["Diazepam 10 mg", "Controlados", "diazepam", "B1", 40, true, "B1"], ["Clonazepam 2 mg", "Controlados", "clonazepam", "B1", 40, true, "B1"]];
  const cc = await db.costCenter.create({ data: { code: "APS-01", name: "Atenção Primária", unitId: U.ubs1.id } }); void cc;
  for (const [idx, [name, groupName, activeIngredient, , minStock, controlled, list344]] of items.entries()) {
    const kind = groupName === "Materiais" ? "MATERIAL" : "MEDICAMENTO"; const it = await db.item.create({ data: { name, kind, groupName, activeIngredient, controlled, list344, minStock } });
    const consumed: { at: Date; qty: number; patientId: string | null }[] = []; if (kind === "MEDICAMENTO") for (let d = 60; d >= 1; d -= 1 + Math.floor(rand() * 4)) consumed.push({ at: addDays(-d), qty: 2 + Math.floor(rand() * (controlled ? 4 : 14)), patientId: pick(pats).id });
    const out = consumed.reduce((s, c) => s + c.qty, 0); const initial = minStock * 3 + out; const cost = Math.round((0.4 + rand() * 6) * 100) / 100;
    const lotF = await db.stockLot.create({ data: { itemId: it.id, unitId: U.farm.id, lot: `L${1000 + Math.floor(rand() * 8999)}`, expiry: addDays(90 + Math.floor(rand() * 500)), qty: idx === 6 ? 4 : Math.max(minStock * 2, Math.round(initial * 0.6) - out), cost } });
    await db.stockLot.create({ data: { itemId: it.id, unitId: U.almox.id, lot: `A${1000 + Math.floor(rand() * 8999)}`, expiry: addDays(40 + Math.floor(rand() * 400)), qty: Math.round(initial * 0.4) + 20, cost } });
    await db.stockMovement.create({ data: { type: "ENTRADA", itemId: it.id, lotId: lotF.id, unitId: U.farm.id, qty: initial, at: addDays(-70), reason: "Compra", userName: "Seed" } });
    for (const c of consumed) await db.stockMovement.create({ data: { type: "SAIDA", itemId: it.id, lotId: lotF.id, unitId: U.farm.id, qty: c.qty, patientId: c.patientId, at: c.at, prescriptionNumber: controlled ? `NR-${Math.floor(rand() * 90000 + 10000)}` : null, userName: "Seed" } });
  }
  console.log(`Seed concluído: ${pats.length} pacientes, ${profs.length} profissionais, ${proto} agendamentos, ${items.length} itens. Logins: admin, gestor, recepcao, regulador, farmaceutico, medico (senha ${PASSWORD}).`);
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
