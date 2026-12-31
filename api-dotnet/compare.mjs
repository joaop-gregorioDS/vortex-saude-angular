// Compara as respostas da API antiga (Node) com a nova (.NET), sobre o mesmo banco.
// Uso: node compare.mjs http://127.0.0.1:3333 http://127.0.0.1:3334
const [oldBase, newBase] = process.argv.slice(2);
const call = async (base, method, path, body, token) => {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, json };
};
// ordena chaves; ignora o que muda a cada chamada
const norm = (v) => Array.isArray(v) ? v.map(norm) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().filter((k) => !['token', 'at'].includes(k) || k === 'at' && false).map((k) => [k, norm(v[k])])) : v;
let fails = 0, total = 0;
const tokens = {};
for (const user of ['admin', 'recepcao', 'farmaceutico']) {
  const [a, b] = await Promise.all([oldBase, newBase].map((u) => call(u, 'POST', '/api/auth/login', { username: user, password: 'Demo@2026' })));
  tokens[user] = [a.json.token, b.json.token];
  check(`login ${user}`, a, b);
}
function check(name, a, b) {
  total++;
  const x = JSON.stringify(norm(a.json)), y = JSON.stringify(norm(b.json));
  if (a.status !== b.status || x !== y) {
    fails++;
    let i = 0; while (x[i] === y[i]) i++;
    console.log(`DIFERE ${name}: ${a.status}/${b.status}\n  node ...${x.slice(Math.max(0, i - 80), i + 120)}\n  .net ...${y.slice(Math.max(0, i - 80), i + 120)}`);
  }
}
const same = async (method, path, body, user = 'admin') => {
  const [a, b] = await Promise.all([oldBase, newBase].map((u, i) => call(u, method, path, body, tokens[user]?.[i])));
  check(`${method} ${path} (${user})`, a, b);
  return a;
};
await same('GET', '/api/auth/me');
await same('GET', '/api/auth/me', undefined, 'ninguem');
await same('POST', '/api/auth/login', { username: 'admin', password: 'errada' });
await same('GET', '/api/ref');
await same('GET', '/api/patients?q=Ma');
await same('GET', '/api/patients?q=a');
const list = await same('GET', '/api/pacientes/?page=2&size=10');
await same('GET', '/api/pacientes/?q=Silva');
await same('GET', '/api/pacientes/', undefined, 'farmaceutico');
await same('GET', '/api/pacientes/duplicados');
await same('GET', '/api/pacientes/duplicados', undefined, 'recepcao');
for (const row of list.json.rows.slice(0, 5)) await same('GET', `/api/pacientes/${row.id}`);
await same('GET', '/api/pacientes/inexistente');
await same('POST', '/api/pacientes/verificar', { name: 'Maria Silva Santos', birthDate: '1980-05-10', motherName: 'Ana Silva', cpf: list.json.rows[0].cpf });
console.log(`${total - fails} de ${total} respostas iguais`);
