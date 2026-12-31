// Compara as respostas da API antiga (Node) com a nova (.NET), em leituras e escritas.
// Cada API usa o SEU banco, clonado do mesmo modelo (seed + compare-fixtures.sql): assim as escritas não se cruzam
// e os registros já existentes têm o mesmo id nos dois lados.
//
// Preparo (o modelo precisa ser semeado no mesmo dia, pois as datas são relativas):
//   1. cd api && npx prisma db push --schema ../api-dotnet/schema.postgres.prisma   (DATABASE_URL = banco modelo)
//   2. TZ=UTC npx tsx src/seed.ts && psql <modelo> < ../api-dotnet/compare-fixtures.sql
//   3. clonar o modelo duas vezes (create database X template modelo), subir Node em um e .NET no outro
//   4. ao terminar, `npx prisma generate` em api/ volta o cliente para o SQLite
// Uso: TZ=UTC node compare.mjs http://127.0.0.1:3333 http://127.0.0.1:3334
const BASES = process.argv.slice(2);
if (BASES.length !== 2) { console.error('uso: node compare.mjs <urlNode> <urlDotnet>'); process.exit(2); }

const call = async (base, method, path, body, token) => {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, json };
};

// ---- comparação tolerante só ao que muda por natureza ----
const ID = /^c[a-z0-9]{20,32}$/;
const ids = new Map(); // id criado no Node -> id criado no .NET
// cada API usa o seu relógio: instantes a poucos segundos um do outro são o mesmo
const sameInstant = (a, b) => /^\d{4}-\d\d-\d\dT/.test(a) && Math.abs(Date.parse(a) - Date.parse(b)) < 30_000;
function diff(a, b, path, voucher) {
  if (a === b) return null;
  if (typeof a === 'string' && typeof b === 'string') {
    if (sameInstant(a, b)) return null;
    if (ID.test(a) && ID.test(b)) {
      if (!ids.has(a)) ids.set(a, b);
      if (ids.get(a) === b) return null;
    }
    return `${path}: ${JSON.stringify(a).slice(0, 200)} != ${JSON.stringify(b).slice(0, 200)}`;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${path}: ${a.length} itens != ${b.length} itens`;
    for (let i = 0; i < a.length; i++) { const d = diff(a[i], b[i], `${path}[${i}]`, voucher); if (d) return d; }
    return null;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (k === 'token') continue;
      if (!(k in a) || !(k in b)) return `${path}.${k}: ${k in a ? 'só no Node' : 'só no .NET'} (${JSON.stringify(a[k] ?? b[k]).slice(0, 120)})`;
      // a senha do comprovante é sorteada (e o código de barras deriva dela)
      if (voucher && (k === 'code' || k === 'svg') && typeof a[k] === 'string' && typeof b[k] === 'string') continue;
      const d = diff(a[k], b[k], `${path}.${k}`, voucher);
      if (d) return d;
    }
    return null;
  }
  return `${path}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`;
}

let fails = 0, total = 0;
const statuses = {};
const tokens = {};

/** Executa a mesma chamada nas duas APIs. `path` e `body` podem ser funções do lado (0 = Node, 1 = .NET). */
async function same(method, path, body, user = 'admin') {
  const [a, b] = await Promise.all(BASES.map((base, i) =>
    call(base, method, typeof path === 'function' ? path(i) : path, typeof body === 'function' ? body(i) : body, tokens[user]?.[i])));
  total++;
  statuses[a.status] = (statuses[a.status] ?? 0) + 1;
  const shown = typeof path === 'function' ? path(0) : path;
  const d = a.status !== b.status ? `status ${a.status} != ${b.status}: ${JSON.stringify(a.json).slice(0, 300)} | ${JSON.stringify(b.json).slice(0, 300)}` : diff(a.json, b.json, '$', shown.includes('voucher'));
  if (process.env.VERBOSE && method !== 'GET') console.log(`  ${a.status} ${method} ${shown} ${a.status >= 400 ? JSON.stringify(a.json.error).slice(0, 220) : ''}`);
  if (d) { fails++; console.log(`DIFERE ${method} ${shown} (${user}) -> ${d}`); }
  return { a, b, json: a.json, status: a.status, of: (read) => (i) => read([a, b][i].json) };
}
const get = (path, user) => same('GET', path, undefined, user);
const post = (path, body, user) => same('POST', path, body, user);
const ymd = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const month = ymd(0).slice(0, 7), year = Number(month.slice(0, 4));

// o login não é comparado: a API .NET passou a exigir o segundo fator, que a Node não tem
for (const user of ['admin', 'gestor', 'recepcao', 'regulador', 'farmaceutico', 'medico', 'enfermeiro']) {
  const credentials = { username: user, password: 'Demo@2026' };
  const [node, net] = await Promise.all(BASES.map((base) => call(base, 'POST', '/api/auth/login', credentials)));
  const session = await call(BASES[1], 'POST', '/api/auth/mfa', { mfaToken: net.json.mfaToken, code: net.json.demoCode });
  tokens[user] = [node.json.token, session.json.token];
}
await get('/api/auth/me'); await get('/api/auth/me', 'ninguem'); await get('/api/auth/me', 'recepcao');
await post('/api/auth/login', { username: 'admin', password: 'errada' }, 'ninguem');
await post('/api/auth/login', { username: 'admin' }, 'ninguem');
const ref = (await get('/api/ref')).json;
await get('/api/ref', 'farmaceutico');
// a busca da .NET ignora maiúsculas, como o SQLite de produção; no PostgreSQL o Node distingue, por isso o termo é capitalizado
await get('/api/patients?q=Silva'); await get('/api/patients?q=a');
const unit = (name) => ref.units.find((u) => u.name === name).id;
const ubs1 = unit('UBS Centro'), ubs2 = unit('UBS Jardim das Flores'), farm = unit('Farmácia Central'), almox = unit('Almoxarifado Central');
const spec = (name) => ref.specialties.find((s) => s.name === name).id;

// ---- pacientes (leitura e escrita) ----
const page = (await get('/api/pacientes/?page=2&size=10')).json;
await get('/api/pacientes?q=Silva'); await get('/api/pacientes?q=silva%20maria'); await get('/api/pacientes/', 'farmaceutico');
await get('/api/pacientes/duplicados'); await get('/api/pacientes/duplicados', 'recepcao');
for (const row of page.rows.slice(0, 5)) await get(`/api/pacientes/${row.id}`);
await get('/api/pacientes/inexistente');
await post('/api/pacientes/verificar', { name: 'Maria Silva Santos', birthDate: '1980-05-10', motherName: 'Ana Silva', cpf: page.rows[0].cpf });
const person = (extra) => ({ name: 'Teresa Cristina Almeida', birthDate: '1980-04-12', sex: 'F', motherName: 'Maria Almeida', city: 'Município Exemplo', cpf: '529.982.247-25', ...extra });
const created = await post('/api/pacientes', person(), 'recepcao');
const newId = created.of((j) => j.id);
const newPatient = (suffix = '') => (i) => `/api/pacientes/${newId(i)}${suffix}`;
await get(newPatient());
await post('/api/pacientes', person({ name: 'TERESA CRISTINA ALMEIDA' }), 'recepcao');
await post('/api/pacientes', person({ cpf: '11111111111' }), 'recepcao');
await post('/api/pacientes', person({ cpf: undefined, cns: '123456789012345' }), 'recepcao');
await post('/api/pacientes', person({ cpf: undefined }), 'recepcao');
await post('/api/pacientes/verificar', { name: 'Teresa Cristina Almeida', birthDate: '1980-04-12', motherName: 'Maria Almeida', cpf: '52998224725' });
await post('/api/pacientes', person({ birthDate: '2999-01-01' }), 'recepcao');
await post('/api/pacientes', person({ name: 'Maria' }), 'recepcao');
await post('/api/pacientes', person({ name: 'Outra Pessoa Silva', cpf: page.rows[0].cpf }), 'recepcao');
await post('/api/pacientes', {}, 'recepcao');
await same('PUT', newPatient(), person({ phone: '(44) 99999-1111', email: 'x' }), 'recepcao');
await same('PUT', newPatient(), person({ phone: '(44) 99999-1111', email: 'teresa@exemplo.com' }), 'recepcao');
await get(newPatient());
await post(newPatient('/inativar'), { reason: 'x' }, 'recepcao');

// ---- agenda ----
const agendas = (await get('/api/agenda/agendas')).json;
await get(`/api/agenda/agendas?from=${ymd(-20)}&to=${ymd(-10)}&unitId=${ubs1}`);
await get(`/api/agenda/agendas?specialtyId=${spec('Pediatria')}`, 'recepcao');
await get('/api/agenda/agendas', 'farmaceutico');
const future = agendas.filter((a) => a.date.slice(0, 10) > ymd(1));
for (const a of future.slice(0, 4)) await get(`/api/agenda/agendas/${a.id}`);
await get('/api/agenda/agendas/nada');
for (const offset of [0, 1]) {
  const m = new Date(Date.UTC(year, Number(month.slice(5)) - 1 + offset, 1));
  await get(`/api/agenda/calendar?year=${m.getUTCFullYear()}&month=${m.getUTCMonth() + 1}`);
}
await get(`/api/agenda/calendar?year=${year}&month=12&unitId=${ubs2}&specialtyId=${spec('Pediatria')}`);
await get('/api/agenda/calendar?year=2026&month=13');
await get('/api/agenda/appointments'); await get(`/api/agenda/appointments?date=${ymd(-7)}`);
await get(`/api/agenda/appointments?patientId=${page.rows[0].id}`);
await get('/api/agenda/leftovers', 'recepcao');
await get(`/api/agenda/leftovers?from=${ymd(2)}&to=${ymd(8)}&originUnitId=${ubs1}&unitId=${ubs2}`, 'recepcao');
await get('/api/agenda/reasons'); await get('/api/agenda/groups');

await get('/api/pacientes?size=100');
const everyone = (await get('/api/pacientes?size=50')).json.rows.filter((p) => p.name !== 'Teresa Cristina Almeida');
// valida em várias agendas: exercita cotas, convênios, reservas, bloqueios, regras por horário, contratos e PPI
const rules = [{}, { procedureCode: '0301010072', agreementId: 'fx-ag1' }, { procedureCode: '0202020380', reasonId: 'x' }, { procedureCode: '0204030153', originUnitId: ubs1, qty: 2 },
  { originUnitId: ubs2, riskLevel: 'ERRADO', esusLocal: 'Lua' }, { encaixe: true }, { span: 3 }, { span: 9, userGroupId: 'x' }];
for (const [i, a] of future.slice(0, 16).entries())
  for (const [k, time] of [[0, '10:40'], [1, '09:00'], [2, '11:00'], [3, '08:00']])
    if ((i + k) % 2 === 0) await post('/api/agenda/validate', { agendaId: a.id, time, patientId: everyone[i].id, ...rules[(i + k / 1 + Math.floor(i / 4)) % rules.length] }, k % 2 ? 'recepcao' : 'admin');
await post('/api/agenda/validate', { agendaId: 'x', time: '08:00', patientId: 'y' });
await post('/api/agenda/validate', { agendaId: 'x', time: '8h' });
await post('/api/agenda/validate', { agendaId: 'x', time: '08:00', patientId: 'y', priority: 9 });

const freeAgendas = [];
for (const a of future.slice(4)) {
  const d = (await get(`/api/agenda/agendas/${a.id}`)).json;
  const livres = d.slots.filter((s) => s.state === 'LIVRE').map((s) => s.time);
  if (livres.length >= 4 && !d.holiday) freeAgendas.push({ ...d, livres });
  if (freeAgendas.length === 4) break;
}
const [A, B, C] = freeAgendas;
const book = await post('/api/agenda/book', { agendaId: A.id, time: A.livres[0], patientId: everyone[20].id, originUnitId: ubs1, procedureCode: '0301010072', agreementId: 'fx-ag1', override: true });
const bookId = book.of((j) => j.appointment?.id);
const appt = (suffix) => (i) => `/api/agenda/appointments/${bookId(i)}${suffix}`;
await post('/api/agenda/book', { agendaId: A.id, time: A.livres[0], patientId: everyone[21].id }, 'recepcao');
await post('/api/agenda/book', { agendaId: A.id, time: A.livres[1], patientId: everyone[20].id }, 'recepcao');
const encaixe = await post('/api/agenda/book', { agendaId: A.id, time: A.livres[0], patientId: everyone[22].id, encaixe: true }, 'recepcao');
await get((i) => `/api/agenda/appointments/${encaixe.of((j) => j.appointment?.id ?? 'x')(i)}/voucher`);
await get(appt('/voucher')); await get(appt('/voucher'));
await post(appt('/status'), { status: 'CONFIRMADO' }, 'recepcao');
await post(appt('/status'), { status: 'OUTRO' }, 'recepcao');
await get(`/api/agenda/agendas/${A.id}`);
await post(appt('/cancel'), { reason: '' }, 'recepcao');
await post(appt('/cancel'), { reason: 'Paciente desistiu' }, 'recepcao');
await post(appt('/cancel'), { reason: 'de novo' }, 'recepcao');
await post(appt('/status'), { status: 'ATENDIDO' });
await get(`/api/agenda/agendas/${A.id}`);
await get(`/api/agenda/appointments?patientId=${everyone[20].id}`);

await post(`/api/agenda/agendas/${B.id}/rules`, { turn: 'MANHA', roles: ['MEDICO'] }, 'recepcao');
await post(`/api/agenda/agendas/${B.id}/rules`, { turn: 'MANHA', time: '08:00' });
await post(`/api/agenda/agendas/${B.id}/rules`, { time: '07:00' });
await post(`/api/agenda/agendas/${B.id}/rules`, { procedureCodes: ['nada'] });
const rule = await post(`/api/agenda/agendas/${B.id}/rules`, { turn: 'MANHA', roles: ['MEDICO'], originUnits: [ubs1], access: 'INTERNO' });
await get(`/api/agenda/agendas/${B.id}/rules`);
await post('/api/agenda/validate', { agendaId: B.id, time: B.livres[0], patientId: everyone[23].id, originUnitId: ubs2 }, 'recepcao');
await same('DELETE', (i) => `/api/agenda/rules/${rule.of((j) => j.id)(i)}`);
await same('DELETE', '/api/agenda/rules/nada');
await post('/api/agenda/reasons', { name: 'Motivo da comparação' }); await post('/api/agenda/reasons', { name: 'Motivo da comparação' }); await post('/api/agenda/reasons', { name: ' ' });
const grupo = await post('/api/agenda/groups', { name: 'Grupo da comparação' }); await post('/api/agenda/groups', { name: 'Grupo da comparação' });
const groupPath = (suffix) => (i) => `/api/agenda/groups/${grupo.of((j) => j.id)(i)}${suffix}`;
await post(groupPath('/book'), { agendaId: B.id });
for (const p of [everyone[24], everyone[25], everyone[24]]) await post(groupPath('/members'), { patientId: p.id });
await get(groupPath('/members')); await get('/api/agenda/groups');
for (const a of future.slice(10, 40).filter((x) => x.free >= 4)) {
  if ((await post(groupPath('/book'), { agendaId: a.id })).status === 200) { await get(`/api/agenda/agendas/${a.id}`); break; }
}

// ---- regulação ----
await get('/api/regulacao/situacoes', 'recepcao'); await get('/api/regulacao/criterios');
await get('/api/regulacao/resumo', 'regulador'); await get('/api/regulacao/resumo', 'recepcao');
const fila = (await get('/api/regulacao/fila', 'regulador')).json;
await get('/api/regulacao/fila?status=AGUARDANDO&kind=CONSULTA'); await get('/api/regulacao/fila?q=silva'); await get('/api/regulacao/fila', 'recepcao');
await get(`/api/regulacao/fila?specialtyId=${spec('Pediatria')}&situation=Solicitada`);
for (const row of fila.slice(0, 3)) { await get(`/api/regulacao/fila/${row.id}`); await get(`/api/regulacao/fila/${row.id}/agendas`); }
await get('/api/regulacao/fila/nada'); await get('/api/regulacao/fila/nada/agendas');
await post('/api/regulacao/inscricoes', { patientId: everyone[30].id }, 'recepcao');
await post('/api/regulacao/inscricoes', { patientId: everyone[30].id, specialtyId: spec('Cardiologia'), justification: 'dor' }, 'recepcao');
await post('/api/regulacao/inscricoes', { patientId: everyone[30].id, procedureCode: '0204030153', kind: 'EXAME', isReturn: true }, 'recepcao');
const entry = await post('/api/regulacao/inscricoes', { patientId: everyone[30].id, specialtyId: spec('Pediatria'), priority: 2, justification: 'Febre recorrente' }, 'recepcao');
const entryPath = (suffix = '') => (i) => `/api/regulacao/fila/${entry.of((j) => j.id)(i)}${suffix}`;
await post('/api/regulacao/inscricoes', { patientId: everyone[30].id, specialtyId: spec('Pediatria') }, 'recepcao');
await get(entryPath(), 'recepcao');
await post(entryPath('/etapas'), { situation: 'Cancelada' }, 'recepcao');
await post(entryPath('/etapas'), { situation: 'Nada' }, 'recepcao');
await post(entryPath('/etapas'), { situation: 'Em análise', observation: 'Em avaliação', priority: 1 }, 'regulador');
await post(entryPath('/etapas'), { situation: 'Regulada' }, 'regulador');
await post(entryPath('/criterio'), { criterion: 'IDOSO' }, 'recepcao');
await post(entryPath('/criterio'), { criterion: 'NADA' }, 'regulador');
await post(entryPath('/criterio'), { criterion: 'IDOSO' }, 'regulador');
await post(entryPath('/criterio'), { criterion: null }, 'regulador');
await post('/api/regulacao/ordenar', (i) => ({ ids: [entry.of((j) => j.id)(i), entry.of((j) => j.id)(i)] }), 'regulador');
await post('/api/regulacao/ordenar', (i) => ({ ids: [entry.of((j) => j.id)(i), fila[0].id] }), 'regulador');
await post('/api/regulacao/ordenar', { ids: [] }, 'regulador');
const options = (await get(entryPath('/agendas'), 'regulador')).json;
await post(entryPath('/agendar'), { agendaId: 'nada', time: '08:00' }, 'regulador');
for (const option of options.slice(0, 6)) {
  const d = (await get(`/api/agenda/agendas/${option.id}`)).json;
  const time = d.slots.find((s) => s.state === 'LIVRE')?.time;
  if (time && (await post(entryPath('/agendar'), { agendaId: option.id, time }, 'regulador')).status === 200) break;
}
await get(entryPath()); await get(`/api/agenda/appointments?patientId=${everyone[30].id}`);

// ---- pronto atendimento ----
const queue = (await get('/api/pronto/fila', 'recepcao')).json;
await get('/api/pronto/config'); await get('/api/painel/publico', 'ninguem'); await get('/api/pronto/fila', 'farmaceutico');
for (const row of queue.rows.slice(0, 3)) await get(`/api/pronto/${row.id}`, 'enfermeiro');
await get('/api/pronto/nada');
await post('/api/pronto/recepcao', { patientId: 'x' }, 'recepcao');
await post('/api/pronto/recepcao', { patientId: everyone[40].id, type: 'ZZ' }, 'recepcao');
const enc = await post('/api/pronto/recepcao', { patientId: everyone[40].id, complaint: '  Dor no peito  ' }, 'recepcao');
await post('/api/pronto/recepcao', { patientId: everyone[40].id }, 'recepcao');
const encPath = (suffix = '') => (i) => `/api/pronto/${enc.of((j) => j.id)(i)}${suffix}`;
await post(encPath('/triagem'), { risk: 2, vitals: {} }, 'recepcao');
await post(encPath('/triagem'), { risk: 9, vitals: { pa: 'abc', fc: 1, temp: 'x' } }, 'enfermeiro');
await post(encPath('/iniciar'), undefined, 'enfermeiro');
await post(encPath('/triagem'), { risk: 2, vitals: { pa: '150x95', fc: 102, temp: 37.2, sat: '96', dor: 7 } }, 'enfermeiro');
await post(encPath('/chamar'), { sector: 'Setor Inexistente' }, 'enfermeiro');
await post(encPath('/chamar'), { sector: 'Consultório 2', room: 'Sala 3' }, 'enfermeiro');
await get('/api/painel/publico', 'ninguem'); await get('/api/pronto/fila', 'recepcao');
await post(encPath('/finalizar'), { assessment: 'ok então', plan: 'repouso' }, 'medico');
await post(encPath('/iniciar'), undefined, 'medico');
await post(encPath('/iniciar'), undefined, 'medico');
await post(encPath('/finalizar'), { assessment: 'HAS descompensada', plan: 'Ajuste de dose', cid: 'XX' }, 'medico');
await post(encPath('/finalizar'), { assessment: ' a ', plan: '' }, 'medico');
await post(encPath('/finalizar'), { assessment: 'HAS descompensada', plan: 'Ajuste de dose', cid: 'I10' }, 'medico');
await get(encPath(), 'medico'); await get('/api/pronto/fila', 'recepcao');

// ---- farmácia ----
await get('/api/farmacia/overview'); await get('/api/farmacia/overview', 'recepcao');
const items = (await get('/api/farmacia/items')).json;
const item = (name) => items.find((i) => i.name.startsWith(name)).id;
const dip = item('Dipirona'), mor = item('Morfina'), ins = item('Insulina');
await get('/api/farmacia/lots'); await get(`/api/farmacia/lots?unitId=${farm}&itemId=${dip}`);
await post('/api/farmacia/dispense', { itemId: dip, unitId: farm, qty: 3, patientId: everyone[1].id }, 'farmaceutico');
await post('/api/farmacia/dispense', { itemId: dip, unitId: farm, qty: 999999 }, 'farmaceutico');
await post('/api/farmacia/dispense', { itemId: mor, unitId: farm, qty: 1 }, 'farmaceutico');
await post('/api/farmacia/dispense', { itemId: mor, unitId: farm, qty: 1, patientId: everyone[1].id, prescriptionNumber: 'NR-1' }, 'farmaceutico');
await post('/api/farmacia/dispense', { itemId: ins, unitId: farm, qty: 2, costCenterId: 'nada' }, 'farmaceutico');
await post('/api/farmacia/dispense', { itemId: ins, unitId: farm, qty: 0 }, 'farmaceutico');
await post('/api/farmacia/dispense', { itemId: ins, unitId: farm, qty: 2 }, 'farmaceutico');
await get(`/api/farmacia/declaration?patientId=${everyone[1].id}`); await get('/api/farmacia/declaration?patientId=x'); await get('/api/farmacia/declaration');
await post('/api/farmacia/entries', { itemId: dip, unitId: farm, lot: 'CMP-1', expiry: ymd(900), qty: 20, cost: 1.5 }, 'farmaceutico');
await post('/api/farmacia/entries', { itemId: dip, unitId: farm, lot: '', expiry: 'x', qty: -1 }, 'farmaceutico');
await post('/api/farmacia/entries', { itemId: dip, unitId: farm, lot: 'CMP-2', expiry: 'ontem', qty: 1 }, 'farmaceutico');
await post('/api/farmacia/cost-centers', { code: 'ur-9', name: 'Urgência' }, 'farmaceutico');
await post('/api/farmacia/cost-centers', { code: 'UR-9', name: 'Urgência' }, 'farmaceutico');
await post('/api/farmacia/cost-centers', { code: '!', name: 'x' }, 'farmaceutico');
const centers = (await get('/api/farmacia/cost-centers')).json;
await post('/api/farmacia/dispense', { itemId: dip, unitId: farm, qty: 4, costCenterId: centers.find((c) => c.code === 'APS-01').id }, 'farmaceutico');
await get('/api/farmacia/cost-centers/report'); await get(`/api/farmacia/cost-centers/report?from=${ymd(-5)}&to=${ymd(0)}&unitId=${farm}`);
await get(`/api/farmacia/purchase/suggest?unitId=${farm}`); await get('/api/farmacia/purchase/suggest');
await post('/api/farmacia/purchase', { unitId: 'x' }, 'farmaceutico');
const buy = await post('/api/farmacia/purchase', { unitId: farm, expectedDate: ymd(20) }, 'farmaceutico');
const buyPath = (i) => `/api/farmacia/purchase/${buy.of((j) => j.id ?? 'x')(i)}/import`;
await get('/api/farmacia/purchase');
await get(`/api/farmacia/reports/forecast?itemId=${ins}&unitId=${farm}`); await get('/api/farmacia/reports/forecast');
for (const csv of ['', 'Nada;L1;2030-01-01;1;1', 'insulina nph;;2030-01-01;1;1', 'Insulina NPH;L1;x;1;1', 'Insulina NPH;L1;2030-01-01;0;1', 'Insulina NPH;L1;2030-01-01;10;abc'])
  await post(buyPath, { csv }, 'farmaceutico');
await post(buyPath, { csv: 'Insulina NPH;IMP-1;2030-01-01;10;2,50;2020-01-01', from: ymd(-1), to: ymd(1) }, 'farmaceutico');
await post(buyPath, { csv: 'Insulina NPH;IMP-1;2030-01-01;10;2,50\n\nInsulina NPH;IMP-2;2031-01-01;1;' }, 'farmaceutico');
await post('/api/farmacia/requisitions', { fromUnitId: farm, toUnitId: farm, lines: [{ itemId: dip, qty: 1 }] });
await post('/api/farmacia/requisitions', { fromUnitId: farm, toUnitId: almox, lines: [] });
await post('/api/farmacia/requisitions', { fromUnitId: farm, toUnitId: almox, lines: [{ itemId: dip, qty: 'x' }] });
const rq = await post('/api/farmacia/requisitions', { fromUnitId: farm, toUnitId: almox, lines: [{ itemId: dip, qty: 5, note: ' Reposição ' }, { itemId: ins, qty: 9999 }] });
const rqPath = (suffix = '') => (i) => `/api/farmacia/requisitions/${rq.of((j) => j.id)(i)}${suffix}`;
await get(rqPath()); await get(rqPath('/voucher'));
await post(rqPath('/serve'), undefined, 'farmaceutico');
await get(rqPath()); await get(rqPath('/voucher?tipo=REQUISICAO')); await get('/api/farmacia/requisitions'); await get('/api/farmacia/requisitions/nada');
await get('/api/farmacia/reports/supply'); await get(`/api/farmacia/reports/supply?unitId=${farm}&days=60`); await get('/api/farmacia/reports/supply?days=900');
await get('/api/farmacia/reports/bmpo'); await get(`/api/farmacia/reports/bmpo?tipo=ANUAL&unitId=${farm}`); await get(`/api/farmacia/reports/bmpo?tri=4&ano=${year}`); await get('/api/farmacia/reports/bmpo?tri=7');
await get(`/api/farmacia/reports/rmnra?mes=${month}`); await get('/api/farmacia/reports/rmnra?mes=2026-13'); await get(`/api/farmacia/reports/rmnra?mes=${month}&unitId=${farm}`);
await get(`/api/farmacia/reports/livro/${mor}?tipo=ANUAL`); await get(`/api/farmacia/reports/livro/${mor}?tipo=ANUAL&unitId=${farm}`); await get(`/api/farmacia/reports/livro/${dip}`); await get('/api/farmacia/reports/livro/nada');
await get(`/api/farmacia/reports/consolidated/${dip}`); await get('/api/farmacia/overview');
await get('/api/farmacia/competences');
await post('/api/farmacia/competences/close', { month: '2026-13' }, 'farmaceutico');
await post('/api/farmacia/competences/close', { month: '2999-01' }, 'farmaceutico');
await post('/api/farmacia/competences/close', { month }, 'farmaceutico');
await post('/api/farmacia/competences/close', { month }, 'farmaceutico');
await post('/api/farmacia/dispense', { itemId: dip, unitId: farm, qty: 1 }, 'farmaceutico');
await post(rqPath('/serve'), undefined, 'farmaceutico');
await get('/api/farmacia/competences');
await post('/api/farmacia/competences/open', { month }, 'farmaceutico');
await post('/api/farmacia/dispense', { itemId: dip, unitId: farm, qty: 1 }, 'farmaceutico');

// ---- dashboards: todos os gráficos, com e sem filtros ----
const boards = (await get('/api/dashboards')).json;
for (const user of ['gestor', 'regulador', 'medico', 'farmaceutico', 'recepcao', 'enfermeiro']) await get('/api/dashboards', user);
for (const d of boards.dashboards) {
  await get(`/api/dashboards/${d.id}/charts`);
  await get(`/api/dashboards/${d.id}/charts?from=${ymd(-400)}&to=${ymd(30)}`);
  await get(`/api/dashboards/${d.id}/charts?unitId=${ubs1}&specialtyId=${spec('Pediatria')}`);
}
await get('/api/dashboards/agenda/charts?from=2000-01-01&to=2000-01-02');
await get(`/api/dashboards/agenda/charts?from=${ymd(0)}&to=${ymd(-9)}`);
await get('/api/dashboards/farmacia/charts', 'regulador'); await get('/api/dashboards/nada/charts');

// ---- fim: inativações ----
await post(newPatient('/inativar'), { reason: 'Óbito informado' });
await get(newPatient()); await get('/api/pacientes?q=Teresa');
await post(`/api/pacientes/${everyone[20].id}/inativar`, { reason: 'Mudança de município' });

console.log(`${total - fails} de ${total} respostas iguais — status vistos: ${JSON.stringify(statuses)}`);
process.exit(fails ? 1 : 0);
