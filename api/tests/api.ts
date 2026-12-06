import { db } from "../src/lib/db";
import { buildApp } from "../src/server";
import { evidence, assert } from "./evidence/harness";

/** Testes de integração da API (HTTP em memória): autenticação, perfis, agendamento, medicamentos e dashboards. */
export async function run() {
  const app = buildApp(); await app.ready();
  const call = async (method: "GET" | "POST" | "DELETE", url: string, token?: string, body?: unknown) => { const r = await app.inject({ method, url, headers: token ? { authorization: `Bearer ${token}` } : {}, payload: body as object | undefined }); let json: any = null; try { json = r.json(); } catch { /* sem corpo */ } return { status: r.statusCode, json }; };
  const login = async (u: string) => (await call("POST", "/api/auth/login", undefined, { username: u, password: "Demo@2026" })).json.token as string;
  const created = { apps: [] as string[], groups: [] as string[], reasons: [] as string[], lots: [] as string[] };
  try {
    await evidence("api.auth", "Login com JWT, bloqueio por tentativas, sessão obrigatória e perfis por módulo", [], async () => {
      assert.equal((await call("GET", "/api/health")).json.ok, true); assert.equal((await call("GET", "/api/agenda/agendas")).status, 401, "sem sessão");
      const bad = await call("POST", "/api/auth/login", undefined, { username: "admin", password: "errada" }); assert.equal(bad.status, 401); assert.match(bad.json.error, /inválidos/);
      assert.equal((await call("POST", "/api/auth/login", undefined, { username: "admin" })).status, 400, "validação do corpo");
      const t = await login("recepcao"); const me = await call("GET", "/api/auth/me", t); assert.equal(me.json.user.role, "RECEPCAO"); assert.deepEqual(me.json.modules.sort(), ["agenda"]);
      assert.equal((await call("GET", "/api/farmacia/overview", t)).status, 403, "recepção não acessa a farmácia"); assert.equal((await call("GET", "/api/dashboards", t)).status, 403);
      const f = await login("farmaceutico"); assert.equal((await call("GET", "/api/farmacia/overview", f)).status, 200); assert.equal((await call("GET", "/api/agenda/agendas", f)).status, 403, "farmacêutico não acessa a agenda");
      assert.equal((await call("GET", "/api/agenda/agendas", "token-invalido")).status, 401);
      for (let i = 0; i < 5; i++) await call("POST", "/api/auth/login", undefined, { username: "medico", password: "x" }); const locked = await call("POST", "/api/auth/login", undefined, { username: "medico", password: "Demo@2026" }); assert.equal(locked.status, 423, "conta bloqueada após 5 tentativas"); await db.user.updateMany({ where: { username: "medico" }, data: { lockedUntil: null, failedAttempts: 0 } });
    });

    await evidence("api.agendamento", "Lista de agendas, grade de horários, validação, marcação com regras, duplicidade, cancelamento com motivo, regras por horário e grupos", [], async () => {
      const t = await login("recepcao"), adm = await login("admin"); const list = await call("GET", "/api/agenda/agendas", t); assert.equal(list.status, 200); assert.ok(list.json.length > 0, "agendas futuras do seed");
      const free = list.json.find((a: any) => a.free > 2 && !a.holiday)!; const d = (await call("GET", `/api/agenda/agendas/${free.id}`, t)).json; assert.equal(d.slots.length, free.slots); assert.ok(d.slots.some((s: any) => s.state === "LIVRE")); assert.ok(d.capacity);
      const slot = d.slots.find((s: any) => s.state === "LIVRE").time; const word = (await db.patient.findFirstOrThrow({ select: { name: true } })).name.split(" ")[0]; const pats = (await call("GET", `/api/patients?q=${encodeURIComponent(word)}`, t)).json; assert.ok(pats.length >= 2, "busca de pacientes"); const p = pats[0], p2 = pats[1];
      const v = await call("POST", "/api/agenda/validate", t, { agendaId: free.id, time: slot, patientId: p.id }); assert.equal(v.status, 200); assert.equal(v.json.ok, true);
      const b = await call("POST", "/api/agenda/book", t, { agendaId: free.id, time: slot, patientId: p.id, originUnitId: d.unitId }); assert.equal(b.status, 201, JSON.stringify(b.json)); created.apps.push(b.json.appointment.id); assert.match(b.json.appointment.notes, /^PROTO-/);
      const dup = await call("POST", "/api/agenda/book", t, { agendaId: free.id, time: slot, patientId: p2.id }); assert.equal(dup.status, 422); assert.match(dup.json.error, /já está ocupado|ocupado/i, "horário ocupado");
      const same = await call("POST", "/api/agenda/book", t, { agendaId: free.id, time: d.slots.filter((s: any) => s.state === "LIVRE")[1].time, patientId: p.id }); assert.equal(same.status, 422); assert.match(same.json.error, /já possui agendamento nesta agenda/, "mesmo paciente na mesma agenda");
      const vc = await call("GET", `/api/agenda/appointments/${b.json.appointment.id}/voucher`, t); assert.equal(vc.status, 200); assert.match(vc.json.code, /^[A-HJ-NP-Z2-9]{10}$/); assert.match(vc.json.svg, /<svg/);
      assert.equal((await call("POST", `/api/agenda/appointments/${b.json.appointment.id}/cancel`, t, { reason: "" })).status, 400); const c = await call("POST", `/api/agenda/appointments/${b.json.appointment.id}/cancel`, t, { reason: "Paciente desistiu" }); assert.equal(c.status, 200); assert.equal((await call("POST", `/api/agenda/appointments/${b.json.appointment.id}/cancel`, t, { reason: "x" })).status, 422, "já cancelado");
      // regras por horário (gestão) e perfis
      assert.equal((await call("POST", `/api/agenda/agendas/${free.id}/rules`, t, { turn: "MANHA", roles: ["MEDICO"] })).status, 403, "recepção não cria regras"); const rr = await call("POST", `/api/agenda/agendas/${free.id}/rules`, adm, { turn: "MANHA", roles: ["MEDICO"] }); assert.equal(rr.status, 201, JSON.stringify(rr.json));
      const blocked = await call("POST", "/api/agenda/validate", t, { agendaId: free.id, time: slot, patientId: p2.id }); assert.match(blocked.json.blocks.join(" "), /grupo de perfis/, "a regra por perfil vale para a recepção"); assert.equal((await call("DELETE", `/api/agenda/rules/${rr.json.id}`, adm)).status, 200);
      // grupos
      const g = await call("POST", "/api/agenda/groups", adm, { name: `API Grupo ${Date.now()}` }); assert.equal(g.status, 201); created.groups.push(g.json.id); assert.equal((await call("POST", "/api/agenda/groups", adm, { name: g.json.name })).status, 422); assert.equal((await call("POST", `/api/agenda/groups/${g.json.id}/members`, adm, { patientId: p.id })).status, 201); assert.equal((await call("GET", "/api/agenda/groups", t)).json.find((x: any) => x.id === g.json.id).members, 1);
      const rs = await call("POST", "/api/agenda/reasons", adm, { name: `API Motivo ${Date.now()}` }); assert.equal(rs.status, 201); created.reasons.push(rs.json.id);
      assert.ok(Array.isArray((await call("GET", "/api/agenda/leftovers", t)).json)); assert.ok(Object.keys((await call("GET", `/api/agenda/calendar?year=${new Date().getFullYear()}&month=${new Date().getMonth() + 1}`, t)).json).length >= 28);
    });

    await evidence("api.farmacia", "Visão geral do estoque, dispensação FEFO com controle de receita, entrada, requisição entre locais, competência e relatórios da Portaria 344", [], async () => {
      const f = await login("farmaceutico"); const ov = (await call("GET", "/api/farmacia/overview", f)).json; assert.ok(ov.items >= 12 && ov.lots > 0);
      const items = (await call("GET", "/api/farmacia/items", f)).json; const units = (await call("GET", "/api/ref", f)).json.units; const farm = units.find((u: any) => u.type === "FARMACIA"), almox = units.find((u: any) => u.type === "ALMOXARIFADO"); const dip = items.find((i: any) => i.name.startsWith("Dipirona")), mor = items.find((i: any) => i.name.startsWith("Morfina"));
      const lotsBefore = (await call("GET", `/api/farmacia/lots?unitId=${farm.id}&itemId=${dip.id}`, f)).json; const before = lotsBefore.reduce((s: number, l: any) => s + l.qty, 0); assert.ok(before > 10);
      const pat = (await db.patient.findFirstOrThrow()).id; const ok = await call("POST", "/api/farmacia/dispense", f, { itemId: dip.id, unitId: farm.id, qty: 3, patientId: pat }); assert.equal(ok.status, 200, JSON.stringify(ok.json)); const after = (await call("GET", `/api/farmacia/lots?unitId=${farm.id}&itemId=${dip.id}`, f)).json.reduce((s: number, l: any) => s + l.qty, 0); assert.equal(after, before - 3);
      assert.equal((await call("POST", "/api/farmacia/dispense", f, { itemId: dip.id, unitId: farm.id, qty: 999999, patientId: pat })).status, 422, "saldo insuficiente"); const ctl = await call("POST", "/api/farmacia/dispense", f, { itemId: mor.id, unitId: farm.id, qty: 1, patientId: pat }); assert.equal(ctl.status, 422); assert.match(ctl.json.error, /informe o número da receita/);
      assert.equal((await call("POST", "/api/farmacia/dispense", f, { itemId: mor.id, unitId: farm.id, qty: 1, patientId: pat, prescriptionNumber: "NR-API-1" })).status, 200);
      const en = await call("POST", "/api/farmacia/entries", f, { itemId: dip.id, unitId: farm.id, lot: "API-L1", expiry: "2030-01-01", qty: 20, cost: 1.5 }); assert.equal(en.status, 201); created.lots.push(en.json.id);
      const rq = await call("POST", "/api/farmacia/requisitions", f, { fromUnitId: farm.id, toUnitId: almox.id, lines: [{ itemId: dip.id, qty: 5, note: "Reposição API" }] }); assert.equal(rq.status, 201); const view = (await call("GET", `/api/farmacia/requisitions/${rq.json.id}`, f)).json; assert.equal(view.lines[0].note, "Reposição API"); const sv = await call("POST", `/api/farmacia/requisitions/${rq.json.id}/serve`, f); assert.equal(sv.status, 200); assert.equal(sv.json.status, "ATENDIDA"); assert.equal((await call("GET", `/api/farmacia/requisitions/${rq.json.id}/voucher?tipo=REQUISICAO`, f)).json.title, "Comprovante de Requisição de Materiais");
      const month = new Date().toISOString().slice(0, 7); await call("POST", "/api/farmacia/competences/close", f, { month }); const closed = await call("POST", "/api/farmacia/dispense", f, { itemId: dip.id, unitId: farm.id, qty: 1, patientId: pat }); assert.equal(closed.status, 422); assert.match(closed.json.error, /fechada/); assert.equal((await call("POST", "/api/farmacia/competences/open", f, { month })).status, 200); assert.equal((await call("POST", "/api/farmacia/competences/close", f, { month: "99" })).status, 400);
      const bm = (await call("GET", "/api/farmacia/reports/bmpo?tipo=ANUAL", f)).json; assert.ok(bm.some((r: any) => r.list === "A1")); const sp = (await call("GET", `/api/farmacia/reports/supply?unitId=${farm.id}&days=30`, f)).json; assert.ok(sp.rows.length > 0 && sp.rows.some((r: any) => r.coverageDays != null)); assert.equal((await call("GET", "/api/farmacia/reports/rmnra?mes=2026-13", f)).status, 400);
      const lv = await call("GET", `/api/farmacia/reports/livro/${mor.id}?tipo=ANUAL&ano=${new Date().getFullYear()}`, f); assert.equal(lv.status, 200); assert.ok(lv.json.entries.length > 0, "livro de registro com lançamentos");
      assert.equal((await call("GET", `/api/farmacia/reports/livro/${dip.id}`, f)).status, 422, "livro só para controlados");
    });

    await evidence("api.dashboards", "Dashboards por perfil, execução do motor de gráficos e filtros", [], async () => {
      const adm = await login("admin"), rec = await login("regulador"); const list = (await call("GET", "/api/dashboards", adm)).json; assert.ok(list.dashboards.length >= 8); const ag = list.dashboards.find((d: any) => d.id === "agenda"); assert.ok(ag.charts > 3);
      const r = await call("GET", "/api/dashboards/agenda/charts", adm); assert.equal(r.status, 200); const ok = r.json.charts.filter((c: any) => !c.error); assert.ok(ok.length >= ag.charts - 1, `gráficos executados (${ok.length}/${ag.charts})`); assert.ok(ok.some((c: any) => c.total > 0 && c.labels.length > 0), "gráficos com dados do seed");
      assert.equal((await call("GET", "/api/dashboards/farmacia/charts", rec)).status, 403, "perfil sem acesso ao dashboard"); assert.equal((await call("GET", "/api/dashboards/agenda/charts?from=2030-01-02&to=2030-01-01", adm)).status, 422);
      const sum = (r: any) => r.json.charts.reduce((s: number, c: any) => s + (c.total ?? 0), 0); const empty = await call("GET", "/api/dashboards/agenda/charts?from=2000-01-01&to=2000-01-02", adm); assert.ok(sum(empty) < sum(r), "o filtro de período reduz os totais");
    });
  } finally {
    await db.appointmentEvent.deleteMany({ where: { appointmentId: { in: created.apps } } }); await db.appointment.deleteMany({ where: { id: { in: created.apps } } }); await db.userGroupMember.deleteMany({ where: { groupId: { in: created.groups } } }); await db.userGroup.deleteMany({ where: { id: { in: created.groups } } }); await db.visitReason.deleteMany({ where: { id: { in: created.reasons } } });
    await app.close();
  }
}
