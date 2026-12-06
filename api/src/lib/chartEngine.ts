import { db } from "./db";
import { RISK } from "./clinical";

/** Motor de indicadores (onda 3): fontes de dados normalizadas, agrupamento por dimensões, medidas, drill-down e resumo. */

export type Source = "agend" | "fila" | "mov" | "atend" | "entrada" | "saida" | "lotes" | "vac" | "acessos" | "operadores" | "pacientes" | "exames" | "programas" | "familias" | "faturas" | "odonto";
export type Row = { date: Date; dims: Record<string, string>; ids: Record<string, string>; num: Record<string, number>; flags: Record<string, boolean>; q: string; pid?: string };
export type Filters = { from: Date; to: Date; unitId?: string; originId?: string; specialtyId?: string; professionalId?: string; sex?: string; q?: string; patientIds?: string[] };
export type Measure = { name: string; fn: "count" | "sum" | "avg" | "pct" | "distinct" | "perMonth" | "perDay"; f?: string; flag?: string; base?: string };
export type ChartKind = "bars" | "columns" | "pie" | "line" | "value";
export type Spec = { id: string; dash: string; title: string; source: Source; groupBy: string[]; measures: Measure[]; kind: ChartKind; req: number[]; rowFilter?: string; noPeriod?: boolean; top?: number; unit?: string; drill?: string[]; note?: string };
export type ChartData = { id: string; title: string; kind: ChartKind; groupBy: string[]; labels: string[]; series: { name: string; values: number[] }[]; total: number; unit?: string; truncated: boolean; meta: { source: string; type: string; method: string; note?: string }; summary: string };

const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const hourOf = (d: Date) => `${String(d.getHours()).padStart(2, "0")}h`;
const shiftOf = (d: Date) => (d.getHours() < 12 ? "Manhã" : d.getHours() < 18 ? "Tarde" : "Noite");
const ageOfAt = (b: Date, at = new Date()) => Math.floor((at.getTime() - b.getTime()) / (365.25 * 86_400_000));
export const ageBand = (a: number) => (a < 5 ? "00-04" : a < 10 ? "05-09" : a < 20 ? "10-19" : a < 30 ? "20-29" : a < 40 ? "30-39" : a < 50 ? "40-49" : a < 60 ? "50-59" : a < 70 ? "60-69" : "70+");
const sexLabel = (s?: string | null) => (s === "F" ? "Feminino" : s === "M" ? "Masculino" : "Não informado");
const PRIO = ["", "1 · Urgência", "2 · Prioritário", "3 · Rotina", "4 · Eletivo"];
const lc = (s?: string | null) => (s ?? "").toLowerCase();
export const monthLabel = (k: string) => (/^\d{4}-\d{2}$/.test(k) ? `${MES[+k.slice(5) - 1]}/${k.slice(2, 4)}` : k);

/* --------------------------------- dimensões disponíveis por fonte --------------------------------- */
export const DIMS: Record<Source, string[]> = {
  agend: ["ym", "year", "weekday", "unit", "origin", "specialty", "professional", "sex", "status", "priority", "kind", "procGroup", "unitType", "procedure"],
  fila: ["ym", "year", "specialty", "procedure", "priority", "situation", "sex", "origin", "kind", "status"],
  mov: ["ym", "weekday", "operator", "specialty", "procedure", "origin", "situation", "kind"],
  atend: ["ym", "year", "unit", "professional", "risk", "type", "cid", "specialty", "cbo", "procedure", "shift", "prazo", "ageSex", "ageBand", "sex"],
  entrada: ["ym", "unit", "item", "group", "reason"],
  saida: ["ym", "unit", "item", "group", "reason"],
  lotes: ["unit", "item", "group"],
  vac: ["ym", "unit", "vaccine", "sex", "group"],
  acessos: ["ym", "hour", "operator", "result"],
  operadores: ["role", "situation"],
  pacientes: ["sex", "district", "ageBand", "ageSex"],
  exames: ["ym", "year", "unit", "procedure", "situation", "sex"],
  programas: ["ym", "year", "program", "situation", "sex", "ageBand"],
  familias: ["team", "area", "microarea", "district"],
  faturas: ["covenant", "fund", "provider", "competence", "status"],
  odonto: ["sex", "ageBand"],
};
export const NUMS: Record<Source, string[]> = { agend: ["one", "value"], fila: ["one", "days"], mov: ["one"], atend: ["one", "waitMin"], entrada: ["qty", "value", "one"], saida: ["qty", "value", "one"], lotes: ["qty", "value", "one"], vac: ["one"], acessos: ["one"], operadores: ["one"], pacientes: ["one"], exames: ["one"], programas: ["one"], familias: ["one"], faturas: ["one", "gross", "taxes", "total"], odonto: ["one", "cpod", "cariados", "perdidos", "obturados"] };
const NAMES: Record<string, string> = { ym: "Ano e mês", year: "Ano", weekday: "Dia da semana", unit: "Unidade de saúde", origin: "Unidade de origem", specialty: "Especialidade", professional: "Profissional", sex: "Sexo", status: "Situação", priority: "Prioridade", kind: "Tipo", procGroup: "Grupo de procedimento", unitType: "Tipo de unidade", procedure: "Procedimento/exame", situation: "Situação", operator: "Operador", risk: "Classificação de risco", type: "Tipo de atendimento", cid: "CID-10", cbo: "CBO", shift: "Turno", prazo: "Prazo da classificação", ageSex: "Faixa etária e sexo", ageBand: "Faixa etária", item: "Insumo", group: "Grupo", reason: "Tipo de operação", vaccine: "Vacina", hour: "Hora", result: "Resultado", role: "Perfil", district: "Bairro" };
Object.assign(NAMES, { program: "Programa / linha de cuidado", team: "Equipe", area: "Área", microarea: "Microárea", covenant: "Convênio", fund: "Fonte de recurso", provider: "Prestador", competence: "Competência" });
export const dimName = (d: string) => NAMES[d] ?? d;
export const SOURCE_NAMES: Record<Source, string> = { agend: "Agendamentos", fila: "Listas de espera", mov: "Movimentações das listas", atend: "Atendimentos finalizados", entrada: "Entradas de insumos", saida: "Saídas/dispensações de insumos", lotes: "Estoque por lote", vac: "Aplicações de vacinas", acessos: "Acessos ao sistema", operadores: "Operadores", pacientes: "Cadastro de pacientes", exames: "Exames solicitados e com resultado", programas: "Inscrições em programas e linhas de cuidado", familias: "Famílias cadastradas por equipe", faturas: "Faturas de prestadores", odonto: "Odontograma (índice CPOD por paciente)" };

const mkRow = (date: Date, dims: Record<string, string>, ids: Record<string, string>, num: Record<string, number>, flags: Record<string, boolean>, q: string, pid?: string): Row => ({ date, dims, ids, num: { one: 1, ...num }, flags, q: q.toLowerCase(), pid });

/* --------------------------------- carregadores --------------------------------- */
async function lookups() {
  const [units, specs, profs, procs] = await Promise.all([db.unit.findMany(), db.specialty.findMany(), db.professional.findMany(), db.procedure.findMany()]);
  return { un: new Map(units.map((u) => [u.id, u])), sn: new Map(specs.map((s) => [s.id, s.name])), pn: new Map(profs.map((p) => [p.id, p])), pr: new Map(procs.map((p) => [p.code, p])) };
}

export async function loadRows(source: Source, f: Filters, noPeriod = false): Promise<Row[]> {
  const L = await lookups();
  const range = noPeriod ? {} : { gte: f.from, lte: f.to };
  const patientScope = f.patientIds ? { patientId: { in: f.patientIds } } : {};
  if (source === "agend") {
    const aps = await db.appointment.findMany({ where: { date: range, ...patientScope }, include: { patient: true, agenda: true } });
    return aps.map((a) => { const p = a.procedureCode ? L.pr.get(a.procedureCode) : undefined; const ut = L.un.get(a.unitId ?? "")?.type ?? "—"; const prof = a.agenda ? L.pn.get(a.agenda.professionalId) : undefined;
      return mkRow(a.date, { ym: ym(a.date), year: String(a.date.getFullYear()), weekday: WEEKDAYS[a.date.getDay()], unit: L.un.get(a.unitId ?? "")?.name ?? "Não informada", origin: L.un.get(a.originUnitId ?? "")?.name ?? "Não informada", specialty: L.sn.get(a.specialtyId ?? "") ?? "—", professional: prof?.name ?? "—", sex: sexLabel(a.patient.sex), status: a.status, priority: PRIO[a.priority] ?? String(a.priority), kind: p?.kind ?? a.kind, procGroup: (a.procedureCode ?? "—").slice(0, 4), unitType: ut, procedure: p?.name ?? a.procedureCode ?? "—" },
        { unit: a.unitId ?? "", origin: a.originUnitId ?? "", specialty: a.specialtyId ?? "", professional: prof?.id ?? "", sex: a.patient.sex }, { one: 1, value: p?.value ?? 0 }, { absent: a.status === "FALTOU", done: a.status === "ATENDIDO", base: a.status === "FALTOU" || a.status === "ATENDIDO", valid: a.status !== "CANCELADO" }, a.patient.name, a.patientId); });
  }
  if (source === "fila") {
    const ws = await db.waitlistEntry.findMany({ where: { requestedAt: range, ...patientScope }, include: { patient: true } });
    return ws.map((e) => { const open = ["AGUARDANDO", "REGULADO"].includes(e.status); const days = ((open ? Date.now() : e.updatedAt.getTime()) - e.requestedAt.getTime()) / 86_400_000;
      return mkRow(e.requestedAt, { ym: ym(e.requestedAt), year: String(e.requestedAt.getFullYear()), specialty: L.sn.get(e.specialtyId ?? "") ?? "—", procedure: L.pr.get(e.procedureCode ?? "")?.name ?? e.procedureCode ?? "—", priority: PRIO[e.priority] ?? String(e.priority), situation: e.situation, sex: sexLabel(e.patient.sex), origin: L.un.get(e.originUnit ?? "")?.name ?? e.originUnit ?? "Não informada", kind: e.kind, status: e.status },
        { specialty: e.specialtyId ?? "", origin: e.originUnit ?? "", sex: e.patient.sex }, { days: Math.max(0, days) }, { open }, e.patient.name, e.patientId); });
  }
  if (source === "mov") {
    const st = await db.waitlistStage.findMany({ where: { at: range }, include: { entry: { include: { patient: true } } } });
    return st.filter((s) => !f.patientIds || f.patientIds.includes(s.entry.patientId)).map((s) => mkRow(s.at, { ym: ym(s.at), weekday: WEEKDAYS[s.at.getDay()], operator: s.responsible ?? "Não informado", specialty: L.sn.get(s.entry.specialtyId ?? "") ?? "—", procedure: L.pr.get(s.entry.procedureCode ?? "")?.name ?? s.entry.procedureCode ?? "—", origin: L.un.get(s.entry.originUnit ?? "")?.name ?? s.entry.originUnit ?? "Não informada", situation: s.situation, kind: s.entry.kind },
      { specialty: s.entry.specialtyId ?? "", origin: s.entry.originUnit ?? "", sex: s.entry.patient.sex }, {}, {}, s.entry.patient.name, s.entry.patientId));
  }
  if (source === "atend") {
    const es = await db.encounter.findMany({ where: { status: "FINALIZADO", endedAt: range, ...patientScope }, include: { patient: true } });
    return es.filter((e) => e.endedAt).map((e) => { const d = e.endedAt!; const prof = e.professionalId ? L.pn.get(e.professionalId) : undefined; const wait = e.startedAt ? (e.startedAt.getTime() - e.arrivedAt.getTime()) / 60_000 : 0; const lim = e.riskLevel ? RISK[e.riskLevel]?.maxWait : undefined; const age = ageOfAt(e.patient.birthDate, d);
      const prazo = lim == null || !e.startedAt ? "Sem classificação" : wait <= lim ? "No prazo" : "Fora do prazo";
      return mkRow(d, { ym: ym(d), year: String(d.getFullYear()), unit: L.un.get(e.unitId ?? "")?.name ?? "Não informada", professional: e.professionalName ?? prof?.name ?? "—", risk: e.riskLevel ? RISK[e.riskLevel].name.split(" ·")[0] : "Sem classificação", type: e.type, cid: e.cid ?? "Sem CID", specialty: L.sn.get(prof?.specialtyId ?? "") ?? "—", cbo: prof?.cbo ?? "Não informado", procedure: L.pr.get(e.procedureCode ?? "")?.name ?? e.procedureCode ?? "Sem procedimento", shift: shiftOf(d), prazo, ageSex: `${ageBand(age)} · ${sexLabel(e.patient.sex)}`, ageBand: ageBand(age), sex: sexLabel(e.patient.sex) },
        { unit: e.unitId ?? "", specialty: prof?.specialtyId ?? "", professional: e.professionalId ?? "", sex: e.patient.sex }, { waitMin: Math.max(0, wait) }, { onTime: prazo === "No prazo", odonto: e.type === "ODONTO" }, e.patient.name, e.patientId); });
  }
  if (source === "entrada" || source === "saida") {
    const ms = await db.stockMovement.findMany({ where: { type: source === "entrada" ? "ENTRADA" : "SAIDA", at: range }, include: { item: true, lot: true } });
    return ms.map((m) => mkRow(m.at, { ym: ym(m.at), unit: L.un.get(m.unitId)?.name ?? "—", item: m.item.name, group: m.item.groupName ?? "Sem grupo", reason: m.reason ?? "Não informado" }, { unit: m.unitId }, { qty: m.qty, value: m.qty * (m.lot?.cost ?? 0) }, {}, m.item.name, m.patientId ?? undefined));
  }
  if (source === "lotes") {
    const ls = await db.stockLot.findMany({ include: { item: true } }); const now = Date.now();
    return ls.map((l) => mkRow(l.expiry, { unit: L.un.get(l.unitId)?.name ?? "—", item: l.item.name, group: l.item.groupName ?? "Sem grupo" }, { unit: l.unitId }, { qty: l.qty, value: l.qty * l.cost }, { expired: l.expiry.getTime() < now && l.qty > 0, expiring90: l.expiry.getTime() >= now && l.expiry.getTime() < now + 90 * 86_400_000 && l.qty > 0, inStock: l.qty > 0 }, l.item.name));
  }
  if (source === "vac") {
    const vs = await db.vaccineApplication.findMany({ where: { date: range, ...patientScope }, include: { vaccine: true, patient: true } });
    return vs.map((v) => { const g = lc(v.groupName); return mkRow(v.date, { ym: ym(v.date), unit: L.un.get(v.unitId ?? "")?.name ?? "Não informada", vaccine: v.vaccine.name, sex: sexLabel(v.patient.sex), group: v.groupName ?? "Rotina" }, { unit: v.unitId ?? "", sex: v.patient.sex }, {}, { gestante: g.includes("gestante"), puerpera: g.includes("puérpera") || g.includes("puerpera"), viajante: g.includes("viajante") }, v.patient.name, v.patientId); });
  }
  if (source === "acessos") {
    const ls = await db.loginLog.findMany({ where: { at: range } });
    return ls.map((l) => mkRow(l.at, { ym: ym(l.at), hour: hourOf(l.at), operator: l.identifier, result: l.success ? "Sucesso" : "Falha" }, {}, {}, { success: l.success }, l.identifier, l.identifier));
  }
  if (source === "operadores") {
    const us = await db.user.findMany();
    return us.map((u) => mkRow(u.createdAt, { role: u.role, situation: u.active ? "Ativo" : "Inativo" }, { unit: u.unitId ?? "" }, {}, { active: u.active }, u.name, u.id));
  }
  if (source === "exames") {
    const xs = await db.examRequest.findMany({ where: { createdAt: range }, include: { encounter: { include: { patient: true } } } });
    return xs.filter((x) => !f.patientIds || f.patientIds.includes(x.encounter.patientId)).map((x) => { const e = x.encounter;
      return mkRow(x.createdAt, { ym: ym(x.createdAt), year: String(x.createdAt.getFullYear()), unit: L.un.get(e.unitId ?? "")?.name ?? "Não informada", procedure: L.pr.get(x.procedureCode)?.name ?? x.procedureCode, situation: x.status === "RESULTADO" ? "Resultado lançado" : "Solicitado", sex: sexLabel(e.patient.sex) },
        { unit: e.unitId ?? "", sex: e.patient.sex }, {}, { done: x.status === "RESULTADO" }, e.patient.name, e.patientId); });
  }
  if (source === "programas") {
    const [es, progs] = await Promise.all([db.programEnrollment.findMany({ where: { enrolledAt: range, ...patientScope } }), db.program.findMany()]); const pm = new Map(progs.map((p) => [p.id, p])); const pats = await db.patient.findMany({ where: { id: { in: [...new Set(es.map((e) => e.patientId))] } } }); const pt = new Map(pats.map((p) => [p.id, p]));
    return es.map((e) => { const pg = pm.get(e.programId); const p = pt.get(e.patientId); const age = p ? ageOfAt(p.birthDate, e.enrolledAt) : 0;
      return mkRow(e.enrolledAt, { ym: ym(e.enrolledAt), year: String(e.enrolledAt.getFullYear()), program: pg?.name ?? "—", template: pg?.template ?? "", situation: e.exitedAt ? "Encerrada" : "Ativa", sex: sexLabel(p?.sex), ageBand: ageBand(age) }, { sex: p?.sex ?? "" }, {}, { active: !e.exitedAt }, p?.name ?? "", e.patientId); });
  }
  if (source === "familias") {
    const [fs, ds, ms, as, ts, pats] = await Promise.all([db.family.findMany({ where: { active: true } }), db.dwelling.findMany(), db.microarea.findMany(), db.area.findMany(), db.team.findMany({ where: { active: true }, orderBy: { ine: "asc" } }), db.patient.findMany({ select: { id: true, name: true } })]);
    const dw = new Map(ds.map((d) => [d.id, d])), ma = new Map(ms.map((m) => [m.id, m])), ar = new Map(as.map((a) => [a.id, a])), pn = new Map(pats.map((p) => [p.id, p.name]));
    return fs.map((fm) => { const d = fm.dwellingId ? dw.get(fm.dwellingId) : undefined; const m = d?.microareaId ? ma.get(d.microareaId) : undefined; const a = m ? ar.get(m.areaId) : undefined; const t = a ? ts.find((x) => x.areaId === a.id) : undefined;
      return mkRow(fm.createdAt, { team: t ? `${t.name} (${t.ine})` : "Sem equipe vinculada", area: a?.name ?? "Sem área", microarea: m ? `${m.code} · ${m.name}` : "Sem microárea", district: d?.district ?? "Não informado" }, { unit: t?.unitId ?? "" }, {}, {}, pn.get(fm.responsibleId ?? "") ?? "família", fm.responsibleId ?? fm.id); });
  }
  if (source === "faturas") {
    const [is, cs] = await Promise.all([db.billingInvoice.findMany({ where: { at: range } }), db.contract.findMany()]); const cm = new Map(cs.map((c) => [c.id, c]));
    return is.map((i) => { const c = i.contractId ? cm.get(i.contractId) : undefined;
      return mkRow(i.at, { covenant: c?.covenant ?? "Sem convênio", fund: c?.fundSource ?? "Sem fonte de recurso", provider: c?.provider ?? "Sem prestador", competence: i.competence, status: i.status }, { unit: i.unitId ?? "" }, { gross: i.gross, taxes: i.taxes, total: i.total }, { prestador: i.kind === "PRESTADOR" }, c?.provider ?? i.number); });
  }
  if (source === "odonto") {
    const ds = await db.dentalEntry.findMany({ where: { kind: "DIAGNOSTICO", status: { not: "CANCELADO" } }, orderBy: { createdAt: "asc" } }); const last = new Map<string, string>(); for (const d of ds) last.set(`${d.patientId}|${d.tooth}`, d.situation ?? ""); // última situação por dente
    const by = new Map<string, { c: number; p: number; o: number }>(); for (const [k, sit] of last) { const pid = k.split("|")[0]; const x = by.get(pid) ?? { c: 0, p: 0, o: 0 }; if (sit === "CARIE") x.c++; else if (sit === "AUSENTE" || sit === "EXTRACAO_INDICADA") x.p++; else if (sit === "RESTAURADO") x.o++; by.set(pid, x); }
    const pats = await db.patient.findMany({ where: { id: { in: [...by.keys()] }, ...(f.patientIds ? { id: { in: f.patientIds } } : {}) } });
    return pats.map((p) => { const x = by.get(p.id)!; return mkRow(p.createdAt, { sex: sexLabel(p.sex), ageBand: ageBand(ageOfAt(p.birthDate)) }, { sex: p.sex }, { cariados: x.c, perdidos: x.p, obturados: x.o, cpod: x.c + x.p + x.o }, {}, p.name, p.id); });
  }
  // pacientes (população cadastrada)
  const ps = await db.patient.findMany({ where: { active: true, ...(f.patientIds ? { id: { in: f.patientIds } } : {}) } });
  const enc = await db.encounter.findMany({ where: { cid: { not: null }, patientId: { in: ps.map((p) => p.id) } }, select: { patientId: true, cid: true } });
  const has = (pid: string, test: (c: string) => boolean) => enc.some((e) => e.patientId === pid && test((e.cid ?? "").toUpperCase()));
  return ps.map((p) => { const age = ageOfAt(p.birthDate); return mkRow(p.createdAt, { sex: sexLabel(p.sex), district: p.district ?? "Não informado", ageBand: ageBand(age), ageSex: `${ageBand(age)} · ${sexLabel(p.sex)}` }, { sex: p.sex }, {},
    { diabetes: has(p.id, (c) => /^E1[0-4]/.test(c)), hipertensao: has(p.id, (c) => /^I1[0-5]/.test(c)), gestante: p.sex === "F" && has(p.id, (c) => /^(Z34|O)/.test(c)) }, p.name, p.id); });
}

/* --------------------------------- cálculo --------------------------------- */
function passes(r: Row, f: Filters, noPeriod: boolean) {
  if (!noPeriod && (r.date < f.from || r.date > f.to)) return false;
  if (f.unitId && r.ids.unit !== f.unitId) return false;
  if (f.originId && r.ids.origin !== f.originId) return false;
  if (f.specialtyId && r.ids.specialty !== f.specialtyId) return false;
  if (f.professionalId && r.ids.professional !== f.professionalId) return false;
  if (f.sex && r.ids.sex !== f.sex) return false;
  if (f.q && !r.q.includes(f.q.toLowerCase())) return false;
  return true;
}
const ROW_FILTERS: Record<string, (r: Row) => boolean> = {
  consulta: (r) => r.dims.kind === "CONSULTA", exame: (r) => r.dims.kind === "EXAME", naoConsulta: (r) => r.dims.kind !== "CONSULTA",
  aberta: (r) => !!r.flags.open, consultaAberta: (r) => !!r.flags.open && r.dims.kind === "CONSULTA", exameAberta: (r) => !!r.flags.open && r.dims.kind === "EXAME", exameFila: (r) => r.dims.kind === "EXAME",
  valido: (r) => !!r.flags.valid, base: (r) => !!r.flags.base, consultaBase: (r) => !!r.flags.base && r.dims.kind === "CONSULTA", exameBase: (r) => !!r.flags.base && r.dims.kind === "EXAME",
  foraBasica: (r) => !!r.flags.base && r.dims.kind === "CONSULTA" && r.dims.unitType !== "UBS", consultaValida: (r) => !!r.flags.valid && r.dims.kind === "CONSULTA", exameValido: (r) => !!r.flags.valid && r.dims.kind === "EXAME",
  odonto: (r) => !!r.flags.odonto, expiring90: (r) => !!r.flags.expiring90, expired: (r) => !!r.flags.expired, inStock: (r) => !!r.flags.inStock,
  gestante: (r) => !!r.flags.gestante, puerpera: (r) => !!r.flags.puerpera, viajante: (r) => !!r.flags.viajante, success: (r) => !!r.flags.success,
  diabetes: (r) => !!r.flags.diabetes, hipertensao: (r) => !!r.flags.hipertensao, gestantePac: (r) => !!r.flags.gestante,
  realizado: (r) => !!r.flags.done, materna: (r) => r.dims.template === "SISPRENATAL", crianca: (r) => r.dims.template === "CRIANCA", hiperdia: (r) => r.dims.template === "HIPERDIA", prestador: (r) => !!r.flags.prestador,
};
const ORDER: Record<string, string[]> = { weekday: WEEKDAYS, risk: ["Vermelho", "Laranja", "Amarelo", "Verde", "Azul", "Sem classificação"], prazo: ["No prazo", "Fora do prazo", "Sem classificação"], shift: ["Manhã", "Tarde", "Noite"] };
const NATURAL = new Set(["ym", "year", "weekday", "risk", "hour", "ageBand", "ageSex", "priority", "shift", "prazo"]);
const round = (n: number) => Math.round(n * 100) / 100;

function months(f: Filters) { return Math.max(1, (f.to.getTime() - f.from.getTime()) / (30.4375 * 86_400_000)); }
function days(f: Filters) { return Math.max(1, (f.to.getTime() - f.from.getTime()) / 86_400_000); }

function measureOf(rows: Row[], m: Measure, f: Filters): number {
  switch (m.fn) {
    case "count": return rows.length;
    case "sum": return rows.reduce((a, r) => a + (r.num[m.f ?? "one"] ?? 0), 0);
    case "avg": return rows.length ? rows.reduce((a, r) => a + (r.num[m.f ?? "one"] ?? 0), 0) / rows.length : 0;
    case "pct": { const base = rows.filter((r) => r.flags[m.base ?? "base"]); return base.length ? (rows.filter((r) => r.flags[m.flag ?? "absent"] && r.flags[m.base ?? "base"]).length / base.length) * 100 : 0; }
    case "distinct": return new Set(rows.map((r) => r.pid ?? r.q)).size;
    case "perMonth": return rows.reduce((a, r) => a + (r.num[m.f ?? "one"] ?? 0), 0) / months(f);
    case "perDay": return rows.reduce((a, r) => a + (r.num[m.f ?? "one"] ?? 0), 0) / days(f);
  }
}

export function groupRows(rows: Row[], dims: string[], measures: Measure[], f: Filters, opts: { top?: number; natural?: boolean } = {}) {
  if (!dims.length) return { labels: ["Total"], series: measures.map((m) => ({ name: m.name, values: [round(measureOf(rows, m, f))] })), truncated: false };
  const groups = new Map<string, Row[]>();
  for (const r of rows) { const k = dims.map((d) => r.dims[d] ?? "—").join(" · "); const g = groups.get(k); if (g) g.push(r); else groups.set(k, [r]); }
  let keys = [...groups.keys()];
  const natural = opts.natural ?? dims.every((d) => NATURAL.has(d));
  const cmp = (a: string, b: string) => { const d = dims[0]; const ord = ORDER[d]; if (ord) { const i = ord.indexOf(a.split(" · ")[0]) - ord.indexOf(b.split(" · ")[0]); if (i) return i; } return a.localeCompare(b, "pt-BR"); };
  const first = measures[0];
  if (natural) keys.sort(cmp); else keys.sort((a, b) => measureOf(groups.get(b)!, first, f) - measureOf(groups.get(a)!, first, f) || cmp(a, b));
  let truncated = false;
  if (opts.top && !natural && keys.length > opts.top) { keys = keys.slice(0, opts.top); truncated = true; }
  return { labels: keys, series: measures.map((m) => ({ name: m.name, values: keys.map((k) => round(measureOf(groups.get(k)!, m, f))) })), truncated };
}

function describeMethod(spec: Pick<Spec, "measures" | "groupBy" | "source" | "rowFilter">) {
  const m = spec.measures.map((x) => ({ count: "contagem de registros", sum: `soma de ${x.f}`, avg: `média de ${x.f}`, pct: "percentual (faltas ÷ agendamentos realizados ou faltosos)", distinct: "contagem de usuários distintos", perMonth: `média mensal de ${x.f ?? "registros"}`, perDay: `média diária de ${x.f ?? "registros"}` }[x.fn])).join("; ");
  return `${m}${spec.groupBy.length ? `, agrupado por ${spec.groupBy.map(dimName).join(" e ")}` : ""}${spec.rowFilter ? `, considerando apenas registros do critério "${spec.rowFilter}"` : ""}.`;
}
const fmtNum = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export function summarize(title: string, labels: string[], values: number[], unit = "") {
  if (!labels.length || (labels.length === 1 && labels[0] === "Total")) return `${title}: ${fmtNum(values[0] ?? 0)}${unit}.`;
  const total = values.reduce((a, b) => a + b, 0); let mx = 0, mn = 0; values.forEach((v, i) => { if (v > values[mx]) mx = i; if (v < values[mn]) mn = i; });
  return `${title}. ${labels.length} categoria(s); total ${fmtNum(total)}${unit}. Maior: ${labels[mx]} (${fmtNum(values[mx])}${unit}); menor: ${labels[mn]} (${fmtNum(values[mn])}${unit}).`;
}

export async function runSpec(spec: Spec, f: Filters, o: { drillPath?: { dim: string; value: string }[]; top?: number } = {}): Promise<ChartData> {
  const noPeriod = !!spec.noPeriod;
  let rows = (await loadRows(spec.source, f, noPeriod)).filter((r) => passes(r, f, noPeriod));
  if (spec.rowFilter) rows = rows.filter(ROW_FILTERS[spec.rowFilter] ?? (() => true));
  let dims = spec.groupBy;
  if (o.drillPath?.length) {
    for (const s of o.drillPath) rows = rows.filter((r) => (s.dim === "__composite" ? spec.groupBy.map((d) => r.dims[d]).join(" · ") : r.dims[s.dim]) === s.value);
    const next = drillOptions(spec, o.drillPath.filter((p) => p.dim !== "__composite"))[0];
    dims = next ? [next] : [];
  }
  const natural = o.drillPath?.length ? dims.every((d) => NATURAL.has(d)) : undefined;
  const g = groupRows(rows, dims, spec.measures, f, { top: o.top ?? spec.top ?? 10, natural });
  const total = round(g.series[0].values.reduce((a, b) => a + b, 0));
  const unit = spec.unit ?? (spec.measures[0].fn === "pct" ? "%" : undefined);
  return { id: spec.id, title: spec.title, kind: dims.length ? spec.kind : "value", groupBy: dims, labels: g.labels, series: g.series, total, unit, truncated: g.truncated,
    meta: { source: SOURCE_NAMES[spec.source], type: dims.length ? `Gráfico por ${dims.map(dimName).join(" e ")}` : "Indicador numérico", method: describeMethod(spec), note: spec.note }, summary: summarize(spec.title, g.labels, g.series[0].values, unit ?? "") };
}

/** Próximas dimensões disponíveis para detalhar (drill-down) a partir de um ponto do gráfico. */
export function drillOptions(spec: Spec, path: { dim: string; value: string }[]) {
  const used = new Set([...spec.groupBy, ...path.map((p) => p.dim)]);
  return (spec.drill ?? DIMS[spec.source]).filter((d) => !used.has(d));
}
export async function drillSpec(spec: Spec, f: Filters, path: { dim: string; value: string }[], nextDim?: string) {
  const noPeriod = !!spec.noPeriod;
  let rows = (await loadRows(spec.source, f, noPeriod)).filter((r) => passes(r, f, noPeriod));
  if (spec.rowFilter) rows = rows.filter(ROW_FILTERS[spec.rowFilter] ?? (() => true));
  for (const s of path) rows = rows.filter((r) => (s.dim === "__composite" ? spec.groupBy.map((d) => r.dims[d]).join(" · ") : r.dims[s.dim]) === s.value);
  const dim = nextDim ?? drillOptions(spec, path.filter((p) => p.dim !== "__composite"))[0];
  const g = groupRows(rows, dim ? [dim] : [], spec.measures, f, { top: 15 });
  return { dim, labels: g.labels, series: g.series, rows: rows.length, detail: rows.slice(0, 100).map((r) => ({ date: r.date, dims: r.dims })) };
}

export async function chartDataset(data: ChartData) {
  return { title: data.title, module: "dashboards", columns: [...data.groupBy.map(dimName), ...data.series.map((s) => s.name)], rows: data.labels.map((l, i) => [l, ...data.series.map((s) => s.values[i])]) as (string | number)[][] };
}

/** Gráfico personalizado pelo usuário: fonte, dimensão, medida e tipo, validados contra o catálogo de dimensões. */
export function customSpec(o: { source: Source; dim?: string; second?: string; fn: Measure["fn"]; field?: string; kind: ChartKind; title?: string }): Spec | { error: string } {
  if (!DIMS[o.source]) return { error: "Fonte de dados inválida." };
  const dims = [o.dim, o.second].filter(Boolean) as string[];
  if (dims.some((d) => !DIMS[o.source].includes(d))) return { error: "Dimensão não disponível para esta fonte." };
  if (["sum", "avg", "perMonth", "perDay"].includes(o.fn) && !(NUMS[o.source].includes(o.field ?? "") && o.field !== "one")) return { error: "Campo numérico não disponível para esta fonte." };
  if (o.fn === "pct" && o.source !== "agend") return { error: "Percentual de faltas só se aplica a agendamentos." };
  const title = o.title?.trim() || `${SOURCE_NAMES[o.source]}${dims.length ? ` por ${dims.map(dimName).join(" e ")}` : ""}`;
  const m: Measure = { name: o.fn === "count" ? "Quantidade" : o.fn === "pct" ? "% de faltas" : `${o.fn} de ${o.field}`, fn: o.fn, f: o.field, flag: "absent", base: "base" };
  return { id: "custom", dash: "custom", title, source: o.source, groupBy: dims, measures: [m], kind: o.kind, req: [], noPeriod: o.source === "lotes" || o.source === "operadores" || o.source === "pacientes" || o.source === "familias" || o.source === "odonto", top: 12 };
}

/** Resumo geral de um conjunto de gráficos (visão geral, principais pontos e tendências). */
export function overview(title: string, charts: ChartData[]) {
  const lines = charts.map((c) => c.summary);
  return `${title}: ${charts.length} gráfico(s) neste painel. ${lines.slice(0, 5).join(" ")}${lines.length > 5 ? ` (e mais ${lines.length - 5} gráfico(s).)` : ""}`;
}

/** Filtros a partir dos parâmetros de URL (tela e exportação usam o mesmo formato). */
export function filtersFromParams(sp: Record<string, string | undefined>): Filters {
  const to = sp.to ? new Date(sp.to + "T23:59:59") : new Date();
  const from = sp.from ? new Date(sp.from + "T00:00:00") : new Date(to.getFullYear() - 1, to.getMonth(), to.getDate());
  return { from, to, unitId: sp.unit || undefined, originId: sp.origin || undefined, specialtyId: sp.spec || undefined, professionalId: sp.prof || undefined, sex: sp.sex || undefined };
}
