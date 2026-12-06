import { db } from "./db";
import { fmtDateTime, fmtDate, cpfMask, brl } from "./format";
import { roleLabel } from "./nav";

export type Dataset = { title: string; module: string; columns: string[]; rows: (string | number)[][] };

/** Conjuntos de dados exportáveis (PDF, HTML, CSV, DOCX, XML, XLSX, TXT). Módulos adicionam entradas aqui. */
export const DATASETS: Record<string, () => Promise<Dataset>> = {
  async assistencia() {
    const { assistanceSummary } = await import("./cfgCore"); const to = new Date(), from = new Date(to.getFullYear(), to.getMonth(), 1); const sm = await assistanceSummary(from, to);
    const cols = ["atendimentos", "medicamentos", "encaminhamentos", "vacinas", "exames", "odonto", "agendamentos", "transportes", "internacoes"] as const;
    return { title: `Resumo das assistências prestadas (${fmtDate(from)} a ${fmtDate(to)})`, module: "configuracoes", columns: ["Unidade", "Atendimentos", "Medicamentos", "Encaminhamentos", "Vacinas", "Exames", "Odontologia", "Agendamentos", "Transportes", "Internações"], rows: [...sm.rows.map((r) => [r.unit, ...cols.map((k) => r[k])]), ["Total", ...cols.map((k) => sm.total[k])]] };
  },
  async audit() {
    const r = await db.auditLog.findMany({ orderBy: { at: "desc" }, take: 2000 });
    return { title: "Trilha de auditoria", module: "seguranca", columns: ["Data/Hora", "Operador", "Entidade", "ID", "Ação", "Antes", "Depois"], rows: r.map((x) => [fmtDateTime(x.at), x.userName ?? "—", x.entity, x.entityId ?? "", x.action, x.before ?? "", x.after ?? ""]) };
  },
  async logins() {
    const r = await db.loginLog.findMany({ orderBy: { at: "desc" }, take: 2000 });
    return { title: "Acessos e tentativas de acesso", module: "seguranca", columns: ["Data/Hora", "Identificação", "IP", "Resultado", "Motivo"], rows: r.map((x) => [fmtDateTime(x.at), x.identifier, x.ip ?? "", x.success ? "Sucesso" : "Falha", x.reason ?? ""]) };
  },
  async users() {
    const r = await db.user.findMany({ include: { unit: true }, orderBy: { name: "asc" } });
    return { title: "Usuários do sistema", module: "seguranca", columns: ["Nome", "CPF", "E-mail", "Perfil", "Unidade", "Ativo"], rows: r.map((x) => [x.name, cpfMask(x.cpf), x.email, roleLabel(x.role), x.unit?.name ?? "", x.active ? "Sim" : "Não"]) };
  },
  async patients() {
    const r = await db.patient.findMany({ where: { active: true }, orderBy: { name: "asc" }, take: 5000 });
    return { title: "Cadastro de pacientes", module: "pacientes", columns: ["Nome", "Nome social", "Nascimento", "Sexo", "CPF", "CNS", "Mãe", "Telefone", "Bairro"], rows: r.map((p) => [p.name, p.socialName ?? "", fmtDate(p.birthDate), p.sex, p.cpf ? cpfMask(p.cpf) : "", p.cns ?? "", p.motherName, p.phone ?? "", p.district ?? ""]) };
  },
  async appointments() {
    const r = await db.appointment.findMany({ include: { patient: true }, orderBy: [{ date: "desc" }, { time: "asc" }], take: 3000 });
    return { title: "Agendamentos", module: "agenda", columns: ["Data", "Hora", "Paciente", "Tipo", "Prioridade", "Situação"], rows: r.map((a) => [fmtDate(a.date), a.time, a.patient.name, a.kind, a.priority, a.status]) };
  },
  async stock() {
    const r = await db.stockLot.findMany({ include: { item: true, unit: true }, orderBy: [{ item: { name: "asc" } }] });
    return { title: "Saldo em estoque por lote", module: "farmacia", columns: ["Item", "Local", "Lote", "Validade", "Quantidade", "Mínimo", "Controlado"], rows: r.map((l) => [l.item.name, l.unit.name, l.lot, fmtDate(l.expiry), l.qty, l.item.minStock, l.item.controlled ? "Sim" : "Não"]) };
  },
  async conformity() {
    const r = await db.requirement.findMany({ orderBy: { id: "asc" } });
    return { title: "Matriz de conformidade – Anexo I", module: "conformidade", columns: ["#", "Módulo", "Requisito", "Status", "Tela", "Alto risco", "Observação"], rows: r.map((x) => [x.id, x.module, x.text, x.status, x.route ?? "", x.risk ? "Sim" : "Não", x.note ?? ""]) };
  },
  async vaccines() {
    const r = await db.vaccineApplication.findMany({ include: { patient: true, vaccine: true }, orderBy: { date: "desc" }, take: 5000 });
    return { title: "Aplicações de vacinas", module: "vacinas", columns: ["Data", "Paciente", "CNS", "Vacina", "Dose", "Lote", "Grupo"], rows: r.map((a) => [fmtDate(a.date), a.patient.name, a.patient.cns ?? "", a.vaccine.name, a.dose, a.lot ?? "", a.groupName ?? "Rotina"]) };
  },
  async billing() {
    const r = await db.encounter.findMany({ where: { procedureCode: { not: null }, status: "FINALIZADO" }, include: { patient: true }, orderBy: { endedAt: "desc" }, take: 3000 });
    const procs = await db.procedure.findMany();
    const val = new Map(procs.map((p) => [p.code, p]));
    return { title: "Produção ambulatorial (BPA)", module: "faturamento", columns: ["Data", "Paciente", "Procedimento SIGTAP", "Descrição", "Valor"], rows: r.map((e) => [fmtDate(e.endedAt), e.patient.name, e.procedureCode ?? "", val.get(e.procedureCode ?? "")?.name ?? "", brl(val.get(e.procedureCode ?? "")?.value ?? 0)]) };
  },
};
