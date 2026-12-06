import { db, setSetting } from "../../src/lib/db";
import * as core from "../../src/lib/agendaCore";
import * as cap from "../../src/lib/agendaCap";
import { evidence, assert } from "./harness";

const rnd = () => Math.random().toString(36).slice(2, 6);
const D = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12, 0, 0);
const ok = <T extends { ok: boolean }>(x: T): Extract<T, { ok: true }> => { assert.equal(x.ok, true, JSON.stringify(x)); return x as Extract<T, { ok: true }>; };
const bad = (x: { ok: boolean; error?: string; errors?: string[] }, re: RegExp) => { assert.equal(x.ok, false, "esperava falha"); assert.match((x.errors ?? [x.error ?? ""]).join(" | "), re); };
const cr = { units: [] as string[], specs: [] as string[], profs: [] as string[], pats: [] as string[], procs: [] as string[], contracts: [] as string[], holidays: [] as string[] };
const KEYS = ["agenda.funds", "agenda.fundsEncaixe", "agenda.returnDays"];

export async function run() {
  const saved = await db.setting.findMany({ where: { key: { in: KEYS } } }); await db.setting.deleteMany({ where: { key: { in: KEYS } } });
  const U1 = await db.unit.create({ data: { name: `EVID24 UBS ${rnd()}`, type: "UBS" } }), UO = await db.unit.create({ data: { name: `EVID24 Origem ${rnd()}`, type: "UBS" } }), UO2 = await db.unit.create({ data: { name: `EVID24 Origem B ${rnd()}`, type: "UBS" } }); cr.units.push(U1.id, UO.id, UO2.id);
  const S = await db.specialty.create({ data: { name: `EVID24 Esp ${rnd()}` } }); cr.specs.push(S.id);
  const prof = async (n: string) => { const p = await db.professional.create({ data: { name: `EVID24 ${n}`, specialtyId: S.id, unitId: U1.id } }); cr.profs.push(p.id); return p; }; const PR1 = await prof("Dr. Um"), PR2 = await prof("Dr. Dois");
  const pat = async (n: string) => { const p = await db.patient.create({ data: { name: `EVID24 ${n}`, nameKey: n.toUpperCase(), birthDate: new Date(1985, 5, 10), sex: "F", motherName: "Mae" } }); cr.pats.push(p.id); return p; };
  const P = [await pat("Ana"), await pat("Bia"), await pat("Cris"), await pat("Dora"), await pat("Eva")];
  const mkAgenda = async (date: Date, o: Record<string, unknown> = {}) => db.agenda.create({ data: { professionalId: PR1.id, specialtyId: S.id, unitId: U1.id, date, startTime: "08:00", intervalMin: 30, slots: 8, reserved: 0, ...o } });
  const book = (agendaId: string, time: string, patientId: string, extra: Partial<core.BookInput> = {}) => core.bookAppointment({ agendaId, time, patientId, role: "ADMIN", by: "evid24", ...extra });
  const code = `9824${Math.floor(Math.random() * 1e6)}`.slice(0, 10);
  try {
    await evidence("ag2.geracao-periodo", "Geração de agendas por período, dias da semana e turnos (quantidade ou tempo), alerta de conflito, impacto de feriados e cópia de período", [343, 347, 368, 358, 337], async () => {
      const h = await db.holiday.create({ data: { month: 3, day: 12, description: "EVID24 Feriado Teste", scope: "AGENDAMENTO" } }); cr.holidays.push(h.id);
      const base = { professionalId: PR1.id, specialtyId: S.id, unitId: U1.id, from: D(2031, 3, 10), to: D(2031, 3, 23), weekdays: [1, 3], shifts: [{ start: "08:00", end: "12:00", intervalMin: 30 }, { start: "14:00", end: "17:00", slots: 6 }] };
      bad(await cap.generateAgendas({ ...base, professionalId: "x" }), /Profissional inexistente/); bad(await cap.generateAgendas({ ...base, to: D(2031, 3, 1) }), /posterior ao inicial/); bad(await cap.generateAgendas({ ...base, weekdays: [] }), /dias da semana/); bad(await cap.generateAgendas({ ...base, weekdays: [7] }), /dias da semana/); bad(await cap.generateAgendas({ ...base, shifts: [] }), /ao menos um turno/);
      bad(await cap.generateAgendas({ ...base, shifts: [{ start: "12:00", end: "08:00", slots: 4 }] }), /horários inválidos/); bad(await cap.generateAgendas({ ...base, shifts: [{ start: "08:00", end: "09:00", slots: 100 }] }), /menos de 5 minutos/); bad(await cap.generateAgendas({ ...base, shifts: [{ start: "08:00", end: "09:00" }] }), /quantidade de vagas ou o tempo/); bad(await cap.generateAgendas({ ...base, shifts: [{ start: "08:00", end: "12:00", slots: 4 }, { start: "11:00", end: "13:00", slots: 4 }] }), /se sobrepõem/); bad(await cap.generateAgendas({ ...base, from: D(2031, 1, 1), to: D(2032, 6, 1) }), /366 dias/);
      assert.equal(await db.agenda.count({ where: { professionalId: PR1.id } }), 0, "validações não gravam nada");
      const r = ok(await cap.generateAgendas(base)); assert.equal(r.created.length, 8, "4 dias (2 segundas e 2 quartas) x 2 turnos"); assert.deepEqual(r.conflicts, []);
      const as = await db.agenda.findMany({ where: { professionalId: PR1.id }, orderBy: [{ date: "asc" }, { startTime: "asc" }] }); assert.deepEqual(as.map((a) => `${a.date.getDate()}|${a.startTime}|${a.slots}|${a.intervalMin}`), ["10|08:00|8|30", "10|14:00|6|30", "12|08:00|8|30", "12|14:00|6|30", "17|08:00|8|30", "17|14:00|6|30", "19|08:00|8|30", "19|14:00|6|30"], "tempo por turno (30 min → 8 vagas) e quantidade por turno (6 vagas → 30 min)");
      assert.deepEqual(r.holidays, [{ date: "2031-03-12", description: "EVID24 Feriado Teste", vagas: 14, created: true }]);
      const imp = await cap.holidayImpact({ from: D(2031, 3, 1), to: D(2031, 3, 31), unitId: U1.id }); assert.deepEqual(imp.map((x) => [x.date, x.holiday, x.vagas]), [["2031-03-12", "EVID24 Feriado Teste", 8], ["2031-03-12", "EVID24 Feriado Teste", 6]]);
      const again = ok(await cap.generateAgendas(base)); assert.equal(again.created.length, 0); assert.equal(again.conflicts.length, 8, "alerta de conflito com horários ativos do mesmo profissional");
      const part = ok(await cap.generateAgendas({ ...base, shifts: [{ start: "11:00", end: "13:00", slots: 4 }, { start: "18:00", end: "20:00", slots: 4 }] })); assert.deepEqual(part.conflicts.map((c) => `${c.date} ${c.start}`).sort(), ["2031-03-10 11:00", "2031-03-12 11:00", "2031-03-17 11:00", "2031-03-19 11:00"], "só o turno que invade o horário existente conflita"); assert.equal(part.created.length, 4);
      const sk = ok(await cap.generateAgendas({ ...base, professionalId: PR2.id, skipHolidays: true })); assert.equal(sk.created.length, 6); assert.equal(sk.holidays[0].created, false); assert.equal(await db.agenda.count({ where: { professionalId: PR2.id, date: D(2031, 3, 12) } }), 0);
      const src = (await db.agenda.findFirst({ where: { professionalId: PR1.id, date: D(2031, 3, 10), startTime: "08:00" } }))!; ok(await book(src.id, "08:00", P[0].id));
      bad(await cap.copyPeriod({ from: D(2031, 3, 10), to: D(2031, 3, 16), offsetDays: 0, professionalId: PR1.id }), /deslocamento/); bad(await cap.copyPeriod({ from: D(2031, 6, 1), to: D(2031, 6, 2), offsetDays: 7, professionalId: PR1.id }), /Não há horários/);
      const cp = ok(await cap.copyPeriod({ from: D(2031, 3, 10), to: D(2031, 3, 16), offsetDays: 14, professionalId: PR1.id })); assert.equal(cp.created.length, 4 + 2, "2 dias x 2 turnos + os 2 turnos extras de 11h e 18h não conflitantes"); assert.equal(cp.conflicts.length, 0);
      const copied = await db.agenda.findMany({ where: { id: { in: cp.created } } }); assert.ok(copied.every((c) => c.date.getDate() === 24 || c.date.getDate() === 26)); assert.equal(await db.appointment.count({ where: { agendaId: { in: cp.created } } }), 0, "agendamentos não são copiados");
      assert.equal(ok(await cap.copyPeriod({ from: D(2031, 3, 10), to: D(2031, 3, 16), offsetDays: 14, professionalId: PR1.id })).created.length, 0, "repetir a cópia só gera conflitos");
    });

    await evidence("ag2.capacidade-vagas", "Capacidade, utilização e disponibilidade por horário e por turno, relação de agendados por horário e origem, criação/exclusão de vagas e agendamento com mais de uma vaga", [371, 493, 338, 322, 323, 364, 365, 426], async () => {
      const a = await mkAgenda(D(2031, 5, 5), { reserved: 1, slots: 12, startTime: "10:00" }); // 10:00 … 15:30: manhã (10:00, 10:30, 11:00, 11:30) e tarde (8 vagas)
      assert.equal(await cap.agendaCapacity("x"), null); let c = (await cap.agendaCapacity(a.id))!; assert.deepEqual([c.capacity, c.used, c.encaixes, c.available], [11, 0, 0, 11]); assert.deepEqual(c.turns.map((t) => [t.turn, t.slots, t.used, t.free]), [["Manhã", 4, 0, 4], ["Tarde", 8, 0, 8]]);
      ok(await book(a.id, "10:00", P[0].id, { originUnitId: UO.id })); ok(await book(a.id, "10:00", P[1].id, { originUnitId: UO.id, encaixe: true })); ok(await book(a.id, "10:00", P[2].id, { originUnitId: UO2.id, encaixe: true }));
      const sp = ok(await book(a.id, "11:00", P[3].id, { originUnitId: UO2.id, span: 2 })); assert.equal(sp.appointment.span, 2);
      c = (await cap.agendaCapacity(a.id))!; assert.deepEqual([c.capacity, c.used, c.encaixes, c.available], [11, 3, 2, 8], "o agendamento de 2 vagas ocupa 2; os encaixes são contados à parte"); assert.deepEqual(c.turns.map((t) => [t.turn, t.used, t.free]), [["Manhã", 3, 1], ["Tarde", 0, 8]]);
      bad(await book(a.id, "11:30", P[4].id), /Uma das 2 vagas|ocupado/); bad(await book(a.id, "11:30", P[4].id, { span: 2 }), /vagas necessárias já está ocupada/); bad(await book(a.id, "15:30", P[4].id, { span: 2 }), /agenda termina antes/); bad(await book(a.id, "13:00", P[4].id, { span: 7 }), /inválida/); bad(await book(a.id, "13:00", P[4].id, { span: 0 }), /inválida/);
      ok(await book(a.id, "13:00", P[4].id, { span: 3 })); assert.equal((await cap.agendaCapacity(a.id))!.used, 6);
      const ro = (await cap.slotRoster("x")); assert.equal(ro, null); const r = (await cap.slotRoster(a.id))!; const r10 = r.find((x) => x.time === "10:00")!;
      assert.equal(r10.state, "OCUPADO"); assert.equal(r10.encaixes, 2); assert.deepEqual(r10.entries.map((e) => [e.patient, e.status, e.isEncaixe]), [["EVID24 Ana", "AGENDADO", false], ["EVID24 Bia", "AGENDADO", true], ["EVID24 Cris", "AGENDADO", true]]); assert.equal(r10.entries[0].at, "2031-05-05 10:00"); assert.deepEqual(r10.byOrigin, { [UO.name]: 2, [UO2.name]: 1 }, "usuários agendados por unidade de origem do horário");
      assert.equal(r.find((x) => x.time === "11:30")!.state, "OCUPADO_POR_VAGA_ESTENDIDA"); assert.equal(r.find((x) => x.time === "10:30")!.state, "LIVRE"); assert.equal(r.find((x) => x.time === "11:00")!.entries[0].span, 2);
      const free = await db.agenda.create({ data: { professionalId: PR1.id, specialtyId: S.id, unitId: U1.id, date: D(2031, 5, 6), startTime: "08:00", intervalMin: 30, slots: 4, reserved: 1 } });
      assert.equal(ok(await cap.adjustSlots(free.id, 3)).slots, 7); assert.equal((await cap.agendaCapacity(free.id))!.capacity, 6); bad(await cap.adjustSlots("x", 1), /inexistente/); bad(await cap.adjustSlots(free.id, 0), /diferente de zero/); bad(await cap.adjustSlots(free.id, 500), /200 vagas/); bad(await cap.adjustSlots(free.id, -6), /ao menos uma vaga/);
      ok(await book(free.id, "10:30", P[0].id)); bad(await cap.adjustSlots(free.id, -3), /agendamentos nas vagas/); assert.equal(ok(await cap.adjustSlots(free.id, -1)).slots, 6); assert.equal((await db.agenda.findUnique({ where: { id: free.id } }))!.slots, 6);
    });

    await evidence("ag2.disponibilidade-financeira", "Disponibilidade de cotas, limite de gastos, contratos e PPI no agendamento (limite, utilizado e disponível), com bloqueio parametrizável e regra dos encaixes", [409, 459, 455, 380, 382], async () => {
      await db.procedure.create({ data: { code, name: "EVID24 Exame", value: 20, kind: "EXAME" } }); cr.procs.push(code);
      await db.quota.create({ data: { specialtyId: S.id, originUnit: UO.id, month: "2031-06", limitQty: 20, limitValue: 60, label: "EVID24 Cota" } });
      await db.spendLimit.create({ data: { unitId: UO.id, year: 2031, month: 6, groupName: "", valueLimit: 100, qtyLimit: 5, usedValue: 20, usedQty: 1 } });
      const ct = await db.contract.create({ data: { provider: `EVID24 Prestador ${rnd()}`, limitValue: 200, limitQty: 10, usedValue: 190, usedQty: 9, status: "VIGENTE" } }); cr.contracts.push(ct.id); await db.contractItem.create({ data: { contractId: ct.id, code, value: 20 } });
      await db.ppi.create({ data: { year: 2031, month: 6, destCity: "EVID24 Cidade", procedureCode: code, qty: 3, value: 60 } });
      const f = await cap.fundsAvailability({ date: D(2031, 6, 9), procedureCode: code, specialtyId: S.id, originUnitId: UO.id }); assert.equal(f.procedureValue, 20); assert.equal(f.rows.length, 4);
      const by = Object.fromEntries(f.rows.map((r) => [r.source, r])); assert.deepEqual([by.COTA.limitQty, by.COTA.usedQty, by.COTA.availQty, by.COTA.limitValue, by.COTA.availValue, by.COTA.exhausted], [20, 0, 20, 60, 60, false]);
      assert.deepEqual([by.LIMITE.limitQty, by.LIMITE.usedQty, by.LIMITE.availQty, by.LIMITE.limitValue, by.LIMITE.usedValue, by.LIMITE.availValue, by.LIMITE.exhausted], [5, 1, 4, 100, 20, 80, false]);
      assert.deepEqual([by.CONTRATO.availQty, by.CONTRATO.availValue, by.CONTRATO.exhausted], [1, 10, true], "contrato com 1 vaga mas só R$ 10 disponíveis para um procedimento de R$ 20"); assert.deepEqual([by.PPI.availQty, by.PPI.availValue, by.PPI.exhausted], [3, 60, false]); assert.deepEqual(f.exhausted.map((r) => r.source), ["CONTRATO"]);
      assert.equal((await cap.fundsAvailability({ date: D(2031, 7, 9), procedureCode: code, specialtyId: S.id, originUnitId: UO.id })).rows.filter((r) => r.source !== "CONTRATO").length, 0, "outro mês: sem cota, limite nem PPI");
      const a = await mkAgenda(D(2031, 6, 9), { encaixeLimited: true, encaixeLimit: 3 }), lib = await mkAgenda(D(2031, 6, 10), { encaixeLimited: false });
      const o = { originUnitId: UO.id, procedureCode: code };
      let r = await book(a.id, "08:00", P[0].id, o); assert.equal(r.ok, true, "por padrão a disponibilidade financeira é ignorada");
      await setSetting("agenda.funds", "ALERTAR"); r = await book(a.id, "08:30", P[1].id, o); assert.equal(r.ok, true); assert.match(r.warns.join(" "), /Cota física\/financeira indisponível — Contrato .*CONTRATO/);
      await setSetting("agenda.funds", "BLOQUEAR"); const b = await book(a.id, "09:00", P[2].id, o); bad(b, /Cota física\/financeira indisponível — Contrato/); assert.equal((await book(a.id, "09:00", P[2].id, { ...o, override: true })).ok, true, "perfil autorizado pode prosseguir com override");
      await setSetting("agenda.funds", "IGNORAR"); await setSetting("agenda.fundsEncaixe", "1"); assert.equal((await book(a.id, "10:00", P[3].id, o)).ok, true, "agendamento normal segue livre"); bad(await book(a.id, "10:00", P[4].id, { ...o, encaixe: true }), /indisponível — Contrato/);
      assert.equal((await book(a.id, "10:00", P[4].id, { originUnitId: UO.id, procedureCode: "0301010072", encaixe: true })).ok, true, "procedimento sem restrição financeira");
      await setSetting("agenda.funds", "BLOQUEAR"); assert.equal((await book(lib.id, "08:00", P[0].id, { ...o, encaixe: true })).ok, true, "encaixe em agenda sem limite de encaixes não sofre restrição");
      await setSetting("agenda.fundsEncaixe", "0"); const lim = await mkAgenda(D(2031, 6, 11), { encaixeLimited: true, encaixeLimit: 2 }); bad(await book(lim.id, "08:00", P[0].id, { ...o, encaixe: true }), /indisponível — Contrato/);
      await db.quota.updateMany({ where: { label: "EVID24 Cota" }, data: { usedQty: 20 } }); const fx = await cap.fundsAvailability({ date: D(2031, 6, 9), procedureCode: code, specialtyId: S.id, originUnitId: UO.id }); assert.ok(fx.exhausted.some((x) => x.source === "COTA"), "cota física esgotada");
    });

    await evidence("ag2.retorno-encaixe", "Retorno exige consulta da especialidade no período parametrizado; encaixe só nos horários configurados para isso", [478, 479, 419], async () => {
      const a = await mkAgenda(D(2031, 8, 20), { slotType: "RETORNO" }); const hist = async (pid: string, date: Date, status = "ATENDIDO") => db.appointment.create({ data: { patientId: pid, specialtyId: S.id, unitId: U1.id, date, time: "09:00", status } });
      assert.equal((await book(a.id, "08:00", P[0].id)).ok, true, "parâmetro desligado: sem bloqueio"); await setSetting("agenda.returnDays", "30");
      bad(await book(a.id, "08:30", P[1].id), /Retorno bloqueado.*30 dia/); await hist(P[2].id, D(2031, 8, 1)); assert.equal((await book(a.id, "08:30", P[2].id)).ok, true, "consulta atendida 19 dias antes"); await hist(P[3].id, D(2031, 7, 1)); bad(await book(a.id, "09:00", P[3].id), /Retorno bloqueado/);
      await hist(P[4].id, D(2031, 8, 10), "CANCELADO"); bad(await book(a.id, "09:00", P[4].id), /Retorno bloqueado/); await hist(P[4].id, D(2031, 8, 12), "AGENDADO"); assert.equal((await book(a.id, "09:00", P[4].id)).ok, true, "consulta agendada também vale");
      const sem = await mkAgenda(D(2031, 8, 21), { allowEncaixe: false }), com = await mkAgenda(D(2031, 8, 22), { allowEncaixe: true });
      bad(await book(sem.id, "08:00", P[0].id, { encaixe: true }), /não admite encaixes/); assert.equal((await book(com.id, "08:00", P[0].id, { encaixe: true })).ok, true);
    });
  } finally {
    await db.setting.deleteMany({ where: { key: { in: KEYS } } }); for (const s of saved) await db.setting.create({ data: s });
    const ags = (await db.agenda.findMany({ where: { professionalId: { in: cr.profs } }, select: { id: true } })).map((x) => x.id);
    const apIds = (await db.appointment.findMany({ where: { patientId: { in: cr.pats } }, select: { id: true } })).map((x) => x.id); await db.appointmentEvent.deleteMany({ where: { appointmentId: { in: apIds } } }); await db.appointment.deleteMany({ where: { patientId: { in: cr.pats } } }); await db.agendaReserve.deleteMany({ where: { agendaId: { in: ags } } }); await db.agenda.deleteMany({ where: { id: { in: ags } } });
    await db.quota.deleteMany({ where: { specialtyId: { in: cr.specs } } }); await db.spendLimit.deleteMany({ where: { unitId: { in: cr.units } } }); await db.ppi.deleteMany({ where: { destCity: "EVID24 Cidade" } }); await db.contractItem.deleteMany({ where: { contractId: { in: cr.contracts } } }); await db.contract.deleteMany({ where: { id: { in: cr.contracts } } });
    await db.holiday.deleteMany({ where: { id: { in: cr.holidays } } }); await db.patient.deleteMany({ where: { id: { in: cr.pats } } }); await db.professional.deleteMany({ where: { id: { in: cr.profs } } }); await db.specialty.deleteMany({ where: { id: { in: cr.specs } } }); await db.procedure.deleteMany({ where: { code: { in: cr.procs } } }); await db.unit.deleteMany({ where: { id: { in: cr.units } } });
  }
}
