import net from "node:net";
import tls from "node:tls";
import { db, getSetting, setSetting } from "./db";
import type { Dataset } from "./datasets";

/**
 * Núcleo de Mensageria (onda 16): SMS (≥2 servidores), e-mail (SMTP) e WhatsApp (API HTTP), com regras por gatilho/filtro,
 * programação de horário, leitura de respostas, retorno à lista de espera, consulta e relatórios.
 * Os drivers foram verificados apenas contra servidores locais de teste (SMTP e HTTP); nenhum provedor real foi contratado/testado.
 */

type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });
const pad = (n: number) => String(n).padStart(2, "0");
const br = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const brDt = (d: Date) => `${br(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export const CHANNELS = ["SMS", "EMAIL", "WHATSAPP"] as const; export type Channel = (typeof CHANNELS)[number];
export const TRIGGERS = ["AGENDAMENTO_CRIADO", "AGENDAMENTO_CANCELADO", "CONFIRMACAO_PREVIA", "RESULTADO_EXAME", "TRANSPORTE", "AUTORIZACAO", "ESTOQUE_VENCIMENTO", "CID_OCORRENCIA", "MANUAL"] as const; export type Trigger = (typeof TRIGGERS)[number];
export const DRIVERS: Record<Channel, string[]> = { SMS: ["SIMULADO", "HTTP_JSON", "HTTP_FORM"], EMAIL: ["SIMULADO", "SMTP"], WHATSAPP: ["SIMULADO", "WHATSAPP_HTTP"] };
export const PLACEHOLDERS = ["paciente", "data", "hora", "unidade", "especialidade", "profissional", "exame", "opcoes", "destino", "item", "validade", "cid", "mensagem"];

/* ------------------------------ configuração ------------------------------ */
const enabledKey = (ch: Channel) => `msg.${ch.toLowerCase()}.enabled`;
export async function setChannelEnabled(ch: Channel, on: boolean) { await setSetting(enabledKey(ch), on ? "1" : "0"); }
export async function channelEnabled(ch: Channel) { return (await getSetting(enabledKey(ch), "0")) === "1"; }
export async function manualRoles() { return csv(await getSetting("msg.manualRoles", "ADMIN,GESTOR,RECEPCAO")); }
export async function setManualRoles(roles: string[]) { await setSetting("msg.manualRoles", roles.join(",")); }
const isUrl = (u: unknown) => typeof u === "string" && /^https?:\/\/[^\s]+$/i.test(u);
export type ProviderInput = { name: string; channel: Channel; driver: string; config?: Record<string, unknown>; priority?: number };
export async function saveProvider(o: ProviderInput) {
  const e: string[] = []; const c = o.config ?? {}; if (!o.name.trim()) e.push("Informe o nome do servidor."); if (!CHANNELS.includes(o.channel)) e.push("Canal inválido."); else if (!DRIVERS[o.channel].includes(o.driver)) e.push(`Driver ${o.driver} não disponível para ${o.channel}.`);
  if (o.driver === "SMTP") { if (!c.host) e.push("Informe o servidor SMTP."); if (!Number.isInteger(Number(c.port)) || Number(c.port) < 1) e.push("Porta SMTP inválida."); if (!/^\S+@\S+\.\S+$/.test(String(c.from ?? ""))) e.push("Informe a conta de envio (remetente)."); }
  if (["HTTP_JSON", "HTTP_FORM", "WHATSAPP_HTTP"].includes(o.driver) && !isUrl(c.url)) e.push("Informe a URL do servidor (http/https)."); if (c.balanceUrl && !isUrl(c.balanceUrl)) e.push("URL de saldo inválida."); if (o.driver === "HTTP_FORM" && (!c.toParam || !c.messageParam)) e.push("Informe os nomes dos parâmetros de destino e mensagem."); if (o.driver === "WHATSAPP_HTTP" && !c.token) e.push("Informe o token de acesso.");
  if (e.length) return { ok: false as const, error: e.join(" "), errors: e }; return { ok: true as const, provider: await db.msgProvider.create({ data: { name: o.name.trim(), channel: o.channel, driver: o.driver, config: JSON.stringify(c), priority: o.priority ?? 1 } }) };
}
export async function setProviderActive(id: string, active: boolean) { if (!(await db.msgProvider.findUnique({ where: { id } }))) return fail("Servidor inexistente."); await db.msgProvider.update({ where: { id }, data: { active } }); return { ok: true as const }; }
export const maskConfig = (json: string) => { const c = JSON.parse(json) as Record<string, unknown>; for (const k of ["pass", "token", "password"]) if (c[k]) c[k] = "••••••"; return c; };
const cfgOf = (p: { config: string }) => JSON.parse(p.config) as Record<string, string>;

/* ------------------------------ drivers de envio ------------------------------ */
type SendIn = { to: string; subject?: string; body: string };
type SendOut = { ok: boolean; externalId?: string; error?: string; simulated?: boolean };
const fill = (tpl: string, v: Record<string, string>, encode = false) => tpl.replace(/\{(\w+)\}/g, (_, k) => (encode ? encodeURIComponent(v[k] ?? "") : JSON.stringify(v[k] ?? "").slice(1, -1)));
const dig = (o: unknown, path: string) => path.split(".").reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Record<string, unknown>)[k] : undefined), o);
async function smtpSend(c: Record<string, string>, m: SendIn): Promise<SendOut> {
  return new Promise<SendOut>((resolve) => {
    const secure = String(c.secure) === "true" || c.secure === "1"; const port = Number(c.port); let buf = ""; let done = false; const lines: string[] = [];
    const sock: net.Socket = secure ? tls.connect({ host: c.host, port, rejectUnauthorized: String(c.insecureTls) !== "true" }) : net.connect({ host: c.host, port }); sock.setEncoding("utf8"); sock.setTimeout(8000);
    const finish = (r: SendOut) => { if (done) return; done = true; try { sock.destroy(); } catch { /* ignore */ } resolve(r); };
    let notify: (() => void) | null = null; const wait = (): Promise<{ code: number; text: string }> => new Promise((res) => { const tryParse = () => { const ls = buf.split("\r\n"); for (let i = 0; i < ls.length - 1; i++) if (/^\d{3} /.test(ls[i])) { const text = ls.slice(0, i + 1).join("\n"); buf = ls.slice(i + 1).join("\r\n"); notify = null; return res({ code: Number(ls[i].slice(0, 3)), text }); } notify = tryParse; }; tryParse(); });
    const cmd = async (s: string, ok: number[]) => { sock.write(s + "\r\n"); const r = await wait(); lines.push(r.text); if (!ok.includes(r.code)) throw new Error(`SMTP ${r.code}: ${r.text.split("\n").pop()}`); return r; };
    sock.on("error", (e) => finish({ ok: false, error: `Conexão SMTP: ${e.message}` })); sock.on("timeout", () => finish({ ok: false, error: "Tempo esgotado no servidor SMTP." }));
    sock.on("data", (d) => { buf += d; notify?.(); }); (async () => {
      const hello = await wait(); if (hello.code !== 220) throw new Error(`SMTP ${hello.code}`); await cmd("EHLO vortex.local", [250]);
      if (c.user) { await cmd("AUTH LOGIN", [334]); await cmd(Buffer.from(c.user).toString("base64"), [334]); await cmd(Buffer.from(c.pass ?? "").toString("base64"), [235]); }
      await cmd(`MAIL FROM:<${c.from}>`, [250]); await cmd(`RCPT TO:<${m.to}>`, [250, 251]); await cmd("DATA", [354]);
      const subj = `=?UTF-8?B?${Buffer.from(m.subject ?? "Mensagem").toString("base64")}?=`; const msg = [`From: ${c.fromName ? `"${c.fromName}" ` : ""}<${c.from}>`, `To: <${m.to}>`, `Subject: ${subj}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", (Buffer.from(m.body, "utf8").toString("base64").match(/.{1,76}/g) ?? []).join("\r\n")].join("\r\n");
      const r = await cmd(msg + "\r\n.", [250]); await cmd("QUIT", [221]).catch(() => undefined); finish({ ok: true, externalId: (r.text.match(/queued as (\S+)/i)?.[1] ?? r.text.split("\n").pop() ?? "").slice(0, 80) });
    })().catch((e: Error) => finish({ ok: false, error: e.message }));
  });
}
async function httpSend(p: { driver: string; config: string }, m: SendIn): Promise<SendOut> {
  const c = cfgOf(p); const v = { to: m.to, message: m.body, subject: m.subject ?? "" };
  try {
    let res: Response;
    if (p.driver === "HTTP_JSON") res = await fetch(c.url, { method: "POST", headers: { "Content-Type": "application/json", ...(c.headers ? (JSON.parse(c.headers) as Record<string, string>) : {}) }, body: fill(c.bodyTemplate || '{"to":"{to}","message":"{message}"}', v), signal: AbortSignal.timeout(8000) });
    else if (p.driver === "HTTP_FORM") { const params = new URLSearchParams({ [c.toParam]: m.to, [c.messageParam]: m.body, ...(c.extraParams ? (JSON.parse(c.extraParams) as Record<string, string>) : {}) }); res = (c.method ?? "POST").toUpperCase() === "GET" ? await fetch(`${c.url}${c.url.includes("?") ? "&" : "?"}${params}`, { signal: AbortSignal.timeout(8000) }) : await fetch(c.url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: params, signal: AbortSignal.timeout(8000) }); }
    else res = await fetch(c.url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${c.token}` }, body: JSON.stringify({ messaging_product: "whatsapp", to: m.to, type: "text", text: { body: m.body } }), signal: AbortSignal.timeout(8000) });
    const text = await res.text(); if (!res.ok) return { ok: false, error: `HTTP ${res.status}: ${text.slice(0, 160)}` }; if (c.okText && !text.includes(c.okText)) return { ok: false, error: `Resposta do servidor sem "${c.okText}": ${text.slice(0, 120)}` };
    let id = ""; try { const j = JSON.parse(text); id = String((c.idPath ? dig(j, c.idPath) : (dig(j, "id") ?? dig(j, "messages.0.id"))) ?? ""); } catch { id = text.slice(0, 40); } return { ok: true, externalId: id };
  } catch (e) { return { ok: false, error: `Falha de rede: ${(e as Error).message}` }; }
}
export async function sendVia(p: { driver: string; config: string }, m: SendIn): Promise<SendOut> {
  if (p.driver === "SIMULADO") return { ok: true, simulated: true, externalId: `SIM-${Date.now().toString(36)}` }; if (p.driver === "SMTP") return smtpSend(cfgOf(p), m); return httpSend(p, m);
}
/** Saldo de SMS consultado no servidor (904, 901). */
export async function smsBalance(providerId: string): Promise<{ ok: true; balance: number; simulated?: boolean } | Fail> {
  const p = await db.msgProvider.findUnique({ where: { id: providerId } }); if (!p || p.channel !== "SMS") return fail("Servidor de SMS inexistente."); if (p.driver === "SIMULADO") return { ok: true, balance: Number(cfgOf(p).balance ?? 0), simulated: true }; const c = cfgOf(p); if (!c.balanceUrl) return fail("Servidor sem consulta de saldo configurada.");
  try { const res = await fetch(c.balanceUrl, { headers: c.headers ? (JSON.parse(c.headers) as Record<string, string>) : undefined, signal: AbortSignal.timeout(8000) }); const text = await res.text(); if (!res.ok) return fail(`HTTP ${res.status}`); let n: number; if (c.balancePath) n = Number(dig(JSON.parse(text), c.balancePath)); else n = Number((text.match(new RegExp(c.balanceRegex || "(-?\\d+(?:[.,]\\d+)?)"))?.[1] ?? "NaN").replace(",", ".")); return Number.isFinite(n) ? { ok: true, balance: n } : fail("Não foi possível ler o saldo da resposta."); } catch (e) { return fail(`Falha de rede: ${(e as Error).message}`); }
}

/* ------------------------------ regras e modelos ------------------------------ */
export const render = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
export type RuleInput = { name: string; trigger: Trigger; channel: Channel; subject?: string; body: string; daysBefore?: number; sendTime?: string; specialties?: string[]; units?: string[]; professionals?: string[]; exams?: string[]; cbos?: string[]; confirmCodes?: string[]; cancelCodes?: string[]; cancelListCodes?: string[]; cancelReason?: string };
export async function saveRule(o: RuleInput) {
  const e: string[] = []; if (!o.name.trim()) e.push("Informe o nome da regra."); if (!TRIGGERS.includes(o.trigger)) e.push("Gatilho inválido."); if (!CHANNELS.includes(o.channel)) e.push("Canal inválido."); if (o.body.trim().length < 5) e.push("Informe a mensagem (mín. 5 caracteres).");
  const unknown = [...o.body.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => !PLACEHOLDERS.includes(k)); if (unknown.length) e.push(`Campo(s) desconhecido(s) na mensagem: ${[...new Set(unknown)].map((k) => `{${k}}`).join(", ")}.`);
  if (o.trigger === "CONFIRMACAO_PREVIA" && !(o.daysBefore && o.daysBefore >= 1 && o.daysBefore <= 30)) e.push("Informe os dias de antecedência (1 a 30)."); if (o.sendTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(o.sendTime)) e.push("Horário de envio inválido (HH:MM).");
  if (o.channel === "EMAIL" && !o.subject?.trim()) e.push("Informe o assunto do e-mail."); const codes = [...(o.confirmCodes ?? ["1"]), ...(o.cancelCodes ?? ["2"]), ...(o.cancelListCodes ?? ["3"])].map((x) => x.trim().toLowerCase()); if (new Set(codes).size !== codes.length || codes.some((x) => !x)) e.push("As respostas aceitas para confirmar/cancelar/cancelar e voltar à lista devem ser distintas e não vazias.");
  if (e.length) return { ok: false as const, error: e.join(" "), errors: e };
  return { ok: true as const, rule: await db.msgRule.create({ data: { name: o.name.trim(), trigger: o.trigger, channel: o.channel, subject: o.subject?.trim() || null, body: o.body.trim(), daysBefore: o.daysBefore ?? null, sendTime: o.sendTime || null, specialties: (o.specialties ?? []).join(","), units: (o.units ?? []).join(","), professionals: (o.professionals ?? []).join(","), exams: (o.exams ?? []).join(","), cbos: (o.cbos ?? []).join(","), confirmCodes: (o.confirmCodes ?? ["1"]).join(","), cancelCodes: (o.cancelCodes ?? ["2"]).join(","), cancelListCodes: (o.cancelListCodes ?? ["3"]).join(","), cancelReason: o.cancelReason?.trim() || "Cancelado pelo paciente por mensagem" } }) };
}
export async function setRuleActive(id: string, active: boolean) { if (!(await db.msgRule.findUnique({ where: { id } }))) return fail("Regra inexistente."); await db.msgRule.update({ where: { id }, data: { active } }); return { ok: true as const }; }
export async function addRecipient(o: { trigger: Trigger; channel: Channel; name: string; address: string; cidPrefixes?: string[] }) {
  if (!["ESTOQUE_VENCIMENTO", "CID_OCORRENCIA"].includes(o.trigger)) return fail("Destinatários só se aplicam a vencimento de estoque e ocorrência de CID."); if (!o.name.trim()) return fail("Informe o nome."); const addr = o.channel === "EMAIL" ? o.address.trim() : normalizeMobile(o.address); if (o.channel === "EMAIL" ? !/^\S+@\S+\.\S+$/.test(addr ?? "") : !addr) return fail(o.channel === "EMAIL" ? "E-mail inválido." : "Telefone móvel inválido.");
  return { ok: true as const, recipient: await db.msgRecipient.create({ data: { trigger: o.trigger, channel: o.channel, name: o.name.trim(), address: addr!, cidPrefixes: (o.cidPrefixes ?? []).map((x) => x.toUpperCase()).join(",") } }) };
}
export const optionsText = (r: { confirmCodes: string; cancelCodes: string; cancelListCodes: string }) => `${csv(r.confirmCodes)[0]} - Confirmar | ${csv(r.cancelCodes)[0]} - Cancelar | ${csv(r.cancelListCodes)[0]} - Cancelar e voltar para a lista de espera`;

/* ------------------------------ fila e envio ------------------------------ */
/** Telefone móvel brasileiro (DDD + 9 + 8 dígitos) normalizado para E.164 sem "+": 55DDXXXXXXXXX. */
export function normalizeMobile(raw: string | null | undefined): string | null { let d = (raw ?? "").replace(/\D/g, ""); if (d.startsWith("55") && d.length >= 12) d = d.slice(2); if (d.length !== 11 || d[2] !== "9" || /^(\d)\1+$/.test(d) || Number(d.slice(0, 2)) < 11) return null; return `55${d}`; }
export type QueueIn = { channel: Channel; trigger: Trigger; patientId?: string; recipient?: string; subject?: string; body: string; scheduledFor?: Date; appointmentId?: string; by?: string; sendNow?: boolean };
export async function queueMessage(o: QueueIn) {
  let recipient = o.recipient ?? ""; let error: string | null = null;
  if (!recipient && o.patientId) { const p = await db.patient.findUnique({ where: { id: o.patientId } }); if (!p) return fail("Paciente inexistente."); if (o.channel === "EMAIL") { if (/^\S+@\S+\.\S+$/.test(p.email ?? "")) recipient = p.email!; else error = "Paciente sem e-mail válido."; } else { const m = normalizeMobile(p.phone); if (m) recipient = m; else error = "Paciente sem telefone móvel válido."; } }
  if (!recipient && !error) return fail("Informe o destinatário."); if (!o.body.trim()) return fail("Mensagem vazia.");
  const log = await db.msgLog.create({ data: { channel: o.channel, trigger: o.trigger, patientId: o.patientId ?? null, recipient: recipient || "—", subject: o.subject ?? null, body: o.body, status: error ? "FALHA" : "AGENDADA", scheduledFor: o.scheduledFor ?? new Date(), appointmentId: o.appointmentId ?? null, error, by: o.by ?? null } });
  if (!error && o.sendNow !== false && log.scheduledFor <= new Date()) await dispatchOne(log.id); return { ok: true as const, log: (await db.msgLog.findUnique({ where: { id: log.id } }))! };
}
async function dispatchOne(id: string) {
  const l = await db.msgLog.findUnique({ where: { id } }); if (!l || l.status !== "AGENDADA") return; const ch = l.channel as Channel;
  if (!(await channelEnabled(ch))) { await db.msgLog.update({ where: { id }, data: { status: "FALHA", error: `Envio de ${ch === "SMS" ? "SMS" : ch === "EMAIL" ? "e-mail" : "WhatsApp"} desabilitado nas configurações.` } }); return; }
  const ps = await db.msgProvider.findMany({ where: { channel: ch, active: true }, orderBy: { priority: "asc" } }); if (!ps.length) { await db.msgLog.update({ where: { id }, data: { status: "FALHA", error: "Nenhum servidor ativo configurado para o canal." } }); return; }
  const errs: string[] = []; for (const p of ps) { const r = await sendVia(p, { to: l.recipient, subject: l.subject ?? undefined, body: l.body }); if (r.ok) { await db.msgLog.update({ where: { id }, data: { status: "ENVIADA", sentAt: new Date(), providerId: p.id, externalId: r.externalId ?? null, error: errs.length ? `Servidor(es) anterior(es) falharam: ${errs.join("; ")}` : null } }); return; } errs.push(`${p.name}: ${r.error}`); }
  await db.msgLog.update({ where: { id }, data: { status: "FALHA", error: errs.join("; ") } });
}
/** Envia as mensagens programadas cujo horário já chegou (903, 917). */
export async function dispatchDue(now = new Date()) { const due = await db.msgLog.findMany({ where: { direction: "OUT", status: "AGENDADA", scheduledFor: { lte: now } }, orderBy: { scheduledFor: "asc" } }); for (const l of due) await dispatchOne(l.id); return due.length; }
const scheduleAt = (sendTime: string | null | undefined, now = new Date()) => { if (!sendTime) return now; const [h, m] = sendTime.split(":").map(Number); const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m); return t > now ? t : now; };

/* ------------------------------ gatilhos do agendamento ------------------------------ */
type Ap = NonNullable<Awaited<ReturnType<typeof loadAp>>>;
async function loadAp(id: string) {
  const a = await db.appointment.findUnique({ where: { id }, include: { patient: true, agenda: true } }); if (!a) return null; const [unit, spec, prof] = await Promise.all([a.unitId ? db.unit.findUnique({ where: { id: a.unitId } }) : null, a.specialtyId ? db.specialty.findUnique({ where: { id: a.specialtyId } }) : null, a.agenda?.professionalId ? db.professional.findUnique({ where: { id: a.agenda.professionalId } }) : null]); return { ...a, unit, spec, prof };
}
const matches = (r: { specialties: string; units: string; professionals: string; exams: string; cbos: string }, a: Ap) => (!r.specialties || csv(r.specialties).includes(a.specialtyId ?? "")) && (!r.units || csv(r.units).includes(a.unitId ?? "")) && (!r.professionals || csv(r.professionals).includes(a.prof?.id ?? "")) && (!r.exams || csv(r.exams).includes(a.procedureCode ?? "")) && (!r.cbos || csv(r.cbos).includes(a.prof?.cbo ?? ""));
const varsOf = (a: Ap, r?: { confirmCodes: string; cancelCodes: string; cancelListCodes: string }): Record<string, string> => ({ paciente: a.patient.socialName && a.patient.useSocial ? a.patient.socialName : a.patient.name, data: br(a.date), hora: a.time, unidade: a.unit?.name ?? "", especialidade: a.spec?.name ?? "", profissional: a.prof?.name ?? "", exame: a.procedureCode ?? "", opcoes: r ? optionsText(r) : "" });
async function fireAppointment(trigger: Trigger, appointmentId: string, extraFilter?: (r: { id: string }) => boolean) {
  const a = await loadAp(appointmentId); if (!a) return []; const rules = (await db.msgRule.findMany({ where: { trigger, active: true } })).filter((r) => matches(r, a) && (!extraFilter || extraFilter(r))); const out = [];
  for (const r of rules) { const q = await queueMessage({ channel: r.channel as Channel, trigger, patientId: a.patientId, subject: r.subject ? render(r.subject, varsOf(a, r)) : undefined, body: render(r.body, varsOf(a, r)), appointmentId, scheduledFor: trigger === "CONFIRMACAO_PREVIA" ? scheduleAt(r.sendTime) : new Date() }); if (q.ok) out.push(q.log); } return out;
}
export const onAppointmentBooked = (id: string) => fireAppointment("AGENDAMENTO_CRIADO", id);
export const onAppointmentCancelled = (id: string) => fireAppointment("AGENDAMENTO_CANCELADO", id);
/** Solicita confirmação aos pacientes cujo agendamento ocorre daqui a N dias (configurável por regra) (1526, 1533, 1539). */
export async function confirmationSweep(now = new Date()) {
  const rules = await db.msgRule.findMany({ where: { trigger: "CONFIRMACAO_PREVIA", active: true } }); let queued = 0;
  for (const r of rules) { const target = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + (r.daysBefore ?? 1))); const next = new Date(target.getFullYear(), target.getMonth(), target.getDate() + 1); const aps = await db.appointment.findMany({ where: { status: "AGENDADO", date: { gte: target, lt: next } }, select: { id: true } });
    for (const x of aps) { if (await db.msgLog.findFirst({ where: { direction: "OUT", trigger: "CONFIRMACAO_PREVIA", appointmentId: x.id, channel: r.channel } })) continue; const a = await loadAp(x.id); if (!a || !matches(r, a)) continue; const q = await queueMessage({ channel: r.channel as Channel, trigger: "CONFIRMACAO_PREVIA", patientId: a.patientId, subject: r.subject ? render(r.subject, varsOf(a, r)) : undefined, body: render(r.body, varsOf(a, r)), appointmentId: a.id, scheduledFor: scheduleAt(r.sendTime, now) }); if (q.ok) queued++; } }
  return queued;
}
/** Leitura da resposta do paciente: confirma, cancela ou cancela e retorna à lista de espera (1527, 1528, 1535, 1536, 1539). */
export async function receiveReply(o: { channel: Channel; from: string; text: string; at?: Date }) {
  const from = o.channel === "EMAIL" ? o.from.trim().toLowerCase() : normalizeMobile(o.from) ?? o.from.replace(/\D/g, ""); const at = o.at ?? new Date();
  const asks = await db.msgLog.findMany({ where: { direction: "OUT", trigger: "CONFIRMACAO_PREVIA", channel: o.channel, status: "ENVIADA", recipient: from, appointmentId: { not: null } }, orderBy: { createdAt: "desc" } });
  for (const ask of asks) { const ap = await db.appointment.findUnique({ where: { id: ask.appointmentId! } }); if (!ap || !["AGENDADO", "CONFIRMADO"].includes(ap.status)) continue; if (await db.msgLog.findFirst({ where: { direction: "IN", appointmentId: ap.id, replyAction: { in: ["CONFIRMOU", "CANCELOU", "CANCELOU_LISTA"] } } })) continue;
    const rule = (await db.msgRule.findMany({ where: { trigger: "CONFIRMACAO_PREVIA", channel: o.channel } })).find((r) => ask.body.includes(optionsText(r))) ?? (await db.msgRule.findFirst({ where: { trigger: "CONFIRMACAO_PREVIA", channel: o.channel } })); if (!rule) continue; const tok = o.text.trim().toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)[0] ?? "";
    const action = csv(rule.confirmCodes.toLowerCase()).includes(tok) ? "CONFIRMOU" : csv(rule.cancelCodes.toLowerCase()).includes(tok) ? "CANCELOU" : csv(rule.cancelListCodes.toLowerCase()).includes(tok) ? "CANCELOU_LISTA" : "INVALIDA";
    const inbound = await db.msgLog.create({ data: { direction: "IN", channel: o.channel, trigger: "CONFIRMACAO_PREVIA", patientId: ap.patientId, recipient: from, body: o.text, status: "RECEBIDA", scheduledFor: at, sentAt: at, appointmentId: ap.id, replyAction: action } }); const stamp = `[${brDt(at)} ${o.channel}]`;
    if (action === "INVALIDA") { await queueMessage({ channel: o.channel, trigger: "CONFIRMACAO_PREVIA", patientId: ap.patientId, recipient: from, body: `Resposta não reconhecida. Responda: ${optionsText(rule)}`, appointmentId: ap.id }); return { ok: true as const, action, appointmentId: ap.id, inboundId: inbound.id }; }
    let returned = 0; if (action === "CONFIRMOU") { await db.appointment.update({ where: { id: ap.id }, data: { status: "CONFIRMADO", notes: [ap.notes, `${stamp} Paciente confirmou presença.`].filter(Boolean).join("\n") } }); }
    else { const { cancelAppointment } = await import("./agendaCore"); const inList = (await db.waitlistEntry.count({ where: { appointmentId: ap.id } })) > 0; const r = await cancelAppointment(ap.id, { reason: rule.cancelReason, by: `Mensagem (${o.channel})`, enforceDeadline: false, returnToWaitlist: action === "CANCELOU_LISTA" }); if (!r.ok) return { ok: false as const, error: r.error }; returned = r.returned; await db.appointment.update({ where: { id: ap.id }, data: { notes: [ap.notes, `${stamp} Paciente cancelou${action === "CANCELOU_LISTA" ? (inList ? " e retornou à lista de espera" : " (sem lista de espera vinculada)") : ""}.`].filter(Boolean).join("\n") } }); }
    return { ok: true as const, action, appointmentId: ap.id, inboundId: inbound.id, returnedToWaitlist: returned }; }
  return fail("Nenhuma solicitação de confirmação pendente para este remetente.");
}

/* ------------------------------ outros gatilhos ------------------------------ */
async function patientRules(trigger: Trigger, patientId: string, vars: Record<string, string>, appointmentId?: string) {
  const p = await db.patient.findUnique({ where: { id: patientId } }); if (!p) return []; const rules = await db.msgRule.findMany({ where: { trigger, active: true } }); const out = []; const v = { paciente: p.socialName && p.useSocial ? p.socialName : p.name, ...vars };
  for (const r of rules) { const q = await queueMessage({ channel: r.channel as Channel, trigger, patientId, subject: r.subject ? render(r.subject, v) : undefined, body: render(r.body, v), appointmentId, scheduledFor: scheduleAt(r.sendTime) }); if (q.ok) out.push(q.log); } return out;
}
export const notifyExamResult = (patientId: string, exame: string, unidade = "") => patientRules("RESULTADO_EXAME", patientId, { exame, unidade });
export const notifyAuthorization = (patientId: string, item: string, validade = "") => patientRules("AUTORIZACAO", patientId, { item, validade });
export async function notifyTransport(bookingId: string) { const b = await db.tripBooking.findUnique({ where: { id: bookingId } }); if (!b) return []; const t = await db.trip.findUnique({ where: { id: b.tripId } }); const r = t ? await db.transportRoute.findUnique({ where: { id: t.routeId } }) : null; const d = r ? await db.destination.findUnique({ where: { id: r.destinationId } }) : null; return patientRules("TRANSPORTE", b.patientId, { data: t ? br(t.date) : "", hora: t?.depart ?? "", destino: d ? `${d.city}/${d.uf}` : "" }); }
/** Aviso de produtos próximos do vencimento aos destinatários definidos (911, 912). */
export async function stockExpiryNotice(days = 30, now = new Date()) {
  const lots = await db.stockLot.findMany({ where: { qty: { gt: 0 }, blocked: false, expiry: { gte: startOfDay(now), lte: new Date(now.getTime() + days * 86_400_000) } }, include: { item: true, unit: true }, orderBy: { expiry: "asc" } }); if (!lots.length) return [];
  const item = lots.map((l) => `${l.item.name} (lote ${l.lot}, ${l.unit.name}) vence em ${br(l.expiry)}: ${l.qty} un.`).join("\n"); const out = []; const rules = await db.msgRule.findMany({ where: { trigger: "ESTOQUE_VENCIMENTO", active: true } });
  for (const r of rules) for (const rc of await db.msgRecipient.findMany({ where: { trigger: "ESTOQUE_VENCIMENTO", channel: r.channel } })) { if (await db.msgLog.findFirst({ where: { trigger: "ESTOQUE_VENCIMENTO", recipient: rc.address, channel: r.channel, createdAt: { gte: startOfDay(now) } } })) continue; const q = await queueMessage({ channel: r.channel as Channel, trigger: "ESTOQUE_VENCIMENTO", recipient: rc.address, subject: r.subject ? render(r.subject, { item }) : undefined, body: render(r.body, { item, validade: `${days} dias` }), scheduledFor: scheduleAt(r.sendTime, now) }); if (q.ok) out.push(q.log); }
  return out;
}
/** Aviso de ocorrência de CID aos destinatários definidos (913, 914); identifica o paciente apenas por iniciais. */
export async function notifyCid(cid: string, patientId: string, unidade = "") {
  const p = await db.patient.findUnique({ where: { id: patientId } }); if (!p) return []; const ini = p.name.split(/\s+/).filter(Boolean).map((x) => x[0].toUpperCase()).join(". ") + "."; const out = []; const rules = await db.msgRule.findMany({ where: { trigger: "CID_OCORRENCIA", active: true } });
  for (const r of rules) for (const rc of await db.msgRecipient.findMany({ where: { trigger: "CID_OCORRENCIA", channel: r.channel } })) { const pre = csv(rc.cidPrefixes); if (pre.length && !pre.some((x) => cid.toUpperCase().startsWith(x))) continue; const q = await queueMessage({ channel: r.channel as Channel, trigger: "CID_OCORRENCIA", recipient: rc.address, subject: r.subject ? render(r.subject, { cid, unidade, paciente: ini }) : undefined, body: render(r.body, { cid, unidade, paciente: ini, data: br(new Date()) }) }); if (q.ok) out.push(q.log); }
  return out;
}
/** Envio manual por usuário com permissão (916). */
export async function sendManual(o: { by: string; role: string; patientId: string; channel: Channel; body: string; subject?: string }) {
  if (!(await manualRoles()).includes(o.role)) return fail("Seu perfil não tem permissão para envio manual de mensagens."); if (o.body.trim().length < 3) return fail("Informe a mensagem."); const q = await queueMessage({ channel: o.channel, trigger: "MANUAL", patientId: o.patientId, subject: o.subject ?? "Mensagem da Secretaria de Saúde", body: o.body.trim(), by: o.by }); if (!q.ok) return q; return q.log.status === "FALHA" ? { ok: false as const, error: q.log.error ?? "Falha no envio.", log: q.log } : { ok: true as const, log: q.log };
}

/* ------------------------------ consultas e relatórios ------------------------------ */
/** Mensagens enviadas e recebidas de um paciente (1537, 1538, 1542). */
export async function messagesOf(patientId: string, direction?: "OUT" | "IN") { return db.msgLog.findMany({ where: { patientId, ...(direction ? { direction } : {}) }, orderBy: { createdAt: "desc" } }); }
export const TRIGGER_LABEL: Record<string, string> = { AGENDAMENTO_CRIADO: "Agendamento", AGENDAMENTO_CANCELADO: "Cancelamento", CONFIRMACAO_PREVIA: "Confirmação", RESULTADO_EXAME: "Resultado de exame", TRANSPORTE: "Transporte", AUTORIZACAO: "Autorização", ESTOQUE_VENCIMENTO: "Vencimento de estoque", CID_OCORRENCIA: "Ocorrência de CID", MANUAL: "Manual" };
/** Quantidade de mensagens enviadas por data e canal (1543). */
export async function sentSummary(from: Date, to: Date, channel?: Channel): Promise<Dataset> {
  const ls = await db.msgLog.findMany({ where: { direction: "OUT", scheduledFor: { gte: startOfDay(from), lt: new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1) }, ...(channel ? { channel } : {}) } }); const g = new Map<string, { ok: number; fail: number; pend: number }>();
  for (const l of ls) { const k = `${dayKey(l.scheduledFor)}|${l.channel}`; const a = g.get(k) ?? { ok: 0, fail: 0, pend: 0 }; if (l.status === "ENVIADA") a.ok++; else if (l.status === "FALHA") a.fail++; else a.pend++; g.set(k, a); }
  const rows = [...g].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => { const [d, ch] = k.split("|"); return [d.split("-").reverse().join("/"), ch, v.ok, v.fail, v.pend, v.ok + v.fail + v.pend] as (string | number)[]; }); const t = rows.reduce<number[]>((s, r) => [s[0] + Number(r[2]), s[1] + Number(r[3]), s[2] + Number(r[4]), s[3] + Number(r[5])], [0, 0, 0, 0]); rows.push(["TOTAL", "", ...t]);
  return { title: "Mensagens por data e canal", module: "mensageria", columns: ["Data", "Canal", "Enviadas", "Falhas", "Pendentes", "Total"], rows };
}
/** Mensagens enviadas e pacientes destinatários no período (1543, relatório de contatos). */
export async function sentDetail(from: Date, to: Date, o: { channel?: Channel; direction?: "OUT" | "IN" } = {}): Promise<Dataset> {
  const ls = await db.msgLog.findMany({ where: { ...(o.direction ? { direction: o.direction } : {}), scheduledFor: { gte: startOfDay(from), lt: new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1) }, ...(o.channel ? { channel: o.channel } : {}) }, orderBy: { scheduledFor: "asc" } }); const ps = new Map((await db.patient.findMany({ where: { id: { in: ls.map((l) => l.patientId ?? "") } } })).map((p) => [p.id, p.name]));
  return { title: "Contatos com o usuário (mensagens)", module: "mensageria", columns: ["Data/hora", "Sentido", "Canal", "Paciente", "Destino", "Motivo", "Situação", "Mensagem"], rows: ls.map((l) => [brDt(l.scheduledFor), l.direction === "OUT" ? "Enviada" : "Recebida", l.channel, ps.get(l.patientId ?? "") ?? "—", l.recipient, TRIGGER_LABEL[l.trigger] ?? l.trigger, l.replyAction ?? l.status, l.body.slice(0, 120)]) };
}

/* ------------------------------ rotinas e webhook ------------------------------ */
export async function webhookToken() { let t = await getSetting("msg.webhookToken", ""); if (!t) { t = `wh_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`; await setSetting("msg.webhookToken", t); } return t; }
/** Rotinas periódicas: confirmações prévias, avisos de estoque a vencer e envio das mensagens programadas. Deve ser chamada por um agendador (cron). */
export async function runRoutines(now = new Date()) { const confirmations = await confirmationSweep(now); const stock = (await stockExpiryNotice(30, now)).length; const dispatched = await dispatchDue(now); return { confirmations, stock, dispatched }; }
