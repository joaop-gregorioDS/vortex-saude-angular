export type Role = "ADMIN" | "GESTOR" | "MEDICO" | "ENFERMEIRO" | "DENTISTA" | "RECEPCAO" | "FARMACEUTICO" | "REGULADOR" | "ACS" | "VIGILANCIA";
export const ROLES: { id: Role; label: string }[] = [
  { id: "ADMIN", label: "Administrador" }, { id: "GESTOR", label: "Gestor" }, { id: "MEDICO", label: "Médico" },
  { id: "ENFERMEIRO", label: "Enfermeiro" }, { id: "DENTISTA", label: "Dentista" }, { id: "RECEPCAO", label: "Recepção" },
  { id: "FARMACEUTICO", label: "Farmacêutico" }, { id: "REGULADOR", label: "Regulador" }, { id: "ACS", label: "Agente Comunitário" },
  { id: "VIGILANCIA", label: "Vigilância" },
];

export type Mod = {
  slug: string;
  label: string;
  group: string;
  icon: string;
  href: string;
  roles: Role[] | "ALL";
  kind: "FUNCIONAL" | "NAVEGAVEL";
  desc?: string;
};

const CLIN: Role[] = ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO", "DENTISTA"];
const ADM: Role[] = ["ADMIN", "GESTOR"];

export const MODULES: Mod[] = [
  { slug: "inicio", label: "Início", group: "Geral", icon: "home", href: "/", roles: "ALL", kind: "FUNCIONAL" },
  { slug: "pacientes", label: "Pacientes", group: "Atendimento", icon: "users", href: "/pacientes", roles: [...CLIN, "RECEPCAO", "REGULADOR", "ACS"], kind: "FUNCIONAL" },
  { slug: "agenda", label: "Agendamento", group: "Atendimento", icon: "calendar", href: "/agenda", roles: [...CLIN, "RECEPCAO", "REGULADOR"], kind: "FUNCIONAL" },
  { slug: "regulacao", label: "Regulação", group: "Atendimento", icon: "route", href: "/regulacao", roles: [...ADM, "REGULADOR", "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "pronto-atendimento", label: "Pronto Atendimento", group: "Atendimento", icon: "siren", href: "/pronto-atendimento", roles: [...CLIN, "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "recepcao", label: "Recepção e Fila", group: "Atendimento", icon: "users", href: "/recepcao", roles: [...CLIN, "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "prontuario", label: "Prontuário Eletrônico", group: "Atendimento", icon: "stethoscope", href: "/prontuario", roles: CLIN, kind: "FUNCIONAL" },
  { slug: "painel-eletronico", label: "Painel Eletrônico", group: "Atendimento", icon: "tv", href: "/painel-eletronico", roles: [...CLIN, "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "odontologia", label: "Odontologia", group: "Atendimento", icon: "smile", href: "/odontologia", roles: [...ADM, "DENTISTA", "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "farmacia", label: "Central de Medicamentos", group: "Insumos", icon: "pill", href: "/farmacia", roles: [...ADM, "FARMACEUTICO", "MEDICO", "ENFERMEIRO"], kind: "FUNCIONAL" },
  { slug: "vacinas", label: "Vacinas", group: "Saúde coletiva", icon: "syringe", href: "/vacinas", roles: [...ADM, "ENFERMEIRO", "MEDICO", "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "acs", label: "Agentes Comunitários (ACS)", group: "Saúde coletiva", icon: "map-pin", href: "/painel-acs", roles: [...ADM, "ACS", "ENFERMEIRO"], kind: "FUNCIONAL" },
  { slug: "saude-familia", label: "Saúde da Família", group: "Saúde coletiva", icon: "house-heart", href: "/saude-familia", roles: [...ADM, "ENFERMEIRO", "MEDICO", "ACS"], kind: "FUNCIONAL" },
  { slug: "acoes-programaticas", label: "Ações Programáticas", group: "Saúde coletiva", icon: "heart-pulse", href: "/acoes-programaticas", roles: [...ADM, "ENFERMEIRO", "MEDICO", "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "preventivos", label: "Preventivo de Câncer", group: "Saúde coletiva", icon: "ribbon", href: "/preventivos", roles: [...ADM, "ENFERMEIRO", "MEDICO"], kind: "FUNCIONAL" },
  { slug: "vigilancia-epidemiologica", label: "Vigilância Epidemiológica", group: "Vigilância", icon: "activity", href: "/vigilancia-epidemiologica", roles: [...ADM, "VIGILANCIA", "ENFERMEIRO", "MEDICO"], kind: "FUNCIONAL" },
  { slug: "relatorios", label: "Relatórios personalizados", group: "Geral", icon: "file-text", href: "/relatorios", roles: [...ADM, "VIGILANCIA", "ENFERMEIRO", "MEDICO"], kind: "FUNCIONAL" },
  { slug: "vigilancia-sanitaria", label: "Vigilância Sanitária", group: "Vigilância", icon: "clipboard-check", href: "/vigilancia-sanitaria", roles: [...ADM, "VIGILANCIA"], kind: "FUNCIONAL" },
  { slug: "vigilancia-ambiental", label: "Vigilância Ambiental / ACE", group: "Vigilância", icon: "bug", href: "/vigilancia-ambiental", roles: [...ADM, "VIGILANCIA", "ACS"], kind: "FUNCIONAL" },
  { slug: "frotas", label: "Frotas e Ambulâncias", group: "Logística", icon: "ambulance", href: "/frotas", roles: [...ADM, "MEDICO", "RECEPCAO", "REGULADOR"], kind: "FUNCIONAL" },
  { slug: "transporte-tfd", label: "Transporte / TFD", group: "Logística", icon: "bus", href: "/transporte-tfd", roles: [...ADM, "RECEPCAO", "REGULADOR"], kind: "FUNCIONAL" },
  { slug: "alta-complexidade", label: "Alta Complexidade (APAC)", group: "Regulação e faturamento", icon: "hospital", href: "/alta-complexidade", roles: [...ADM, "REGULADOR", "MEDICO"], kind: "FUNCIONAL" },
  { slug: "faturamento", label: "Faturamento", group: "Regulação e faturamento", icon: "receipt", href: "/faturamento", roles: ADM, kind: "FUNCIONAL" },
  { slug: "financiamento-aps", label: "Cofinanciamento APS", group: "Regulação e faturamento", icon: "landmark", href: "/financiamento-aps", roles: ADM, kind: "FUNCIONAL" },
  { slug: "atendimento-social", label: "Atendimento Social", group: "Relacionamento", icon: "hand-heart", href: "/atendimento-social", roles: [...ADM, "RECEPCAO", "ENFERMEIRO"], kind: "FUNCIONAL" },
  { slug: "ouvidoria", label: "Ouvidoria", group: "Relacionamento", icon: "megaphone", href: "/ouvidoria", roles: [...ADM, "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "mensageria", label: "SMS / E-mail / WhatsApp", group: "Relacionamento", icon: "message-circle", href: "/mensageria", roles: [...ADM, "RECEPCAO"], kind: "FUNCIONAL" },
  { slug: "mensagens", label: "Mensagens internas", group: "Relacionamento", icon: "mail", href: "/mensagens", roles: "ALL", kind: "FUNCIONAL" },
  { slug: "dashboards", label: "Dashboards", group: "Gestão", icon: "chart", href: "/dashboards", roles: [...ADM, "REGULADOR", "MEDICO", "ENFERMEIRO", "FARMACEUTICO"], kind: "FUNCIONAL" },
  { slug: "integracoes", label: "Integrações MS", group: "Gestão", icon: "plug", href: "/integracoes", roles: ADM, kind: "FUNCIONAL" },
  { slug: "certificado-digital", label: "Certificado Digital", group: "Gestão", icon: "badge-check", href: "/certificado-digital", roles: [...ADM, "MEDICO", "DENTISTA", "ENFERMEIRO"], kind: "FUNCIONAL" },
  { slug: "app-scanner", label: "APP Scanner", group: "Gestão", icon: "scan", href: "/modulos/app-scanner", roles: [...ADM, "RECEPCAO", "FARMACEUTICO"], kind: "NAVEGAVEL" },
  { slug: "configuracoes", label: "Configurações Gerais", group: "Administração", icon: "settings", href: "/configuracoes", roles: ADM, kind: "FUNCIONAL" },
  { slug: "seguranca", label: "Segurança e Auditoria", group: "Administração", icon: "shield", href: "/seguranca", roles: ["ADMIN"], kind: "FUNCIONAL" },
  { slug: "conformidade", label: "Matriz de Conformidade", group: "Administração", icon: "list-checks", href: "/conformidade", roles: ADM, kind: "FUNCIONAL" },
];

export function canAccess(role: string, mod: Mod, screenAccess?: string | null) {
  if (screenAccess) return screenAccess.split(",").includes(mod.slug) || mod.slug === "inicio";
  return mod.roles === "ALL" || mod.roles.includes(role as Role);
}
export function modulesFor(role: string, screenAccess?: string | null) {
  return MODULES.filter((m) => canAccess(role, m, screenAccess));
}
export const roleLabel = (r: string) => ROLES.find((x) => x.id === r)?.label ?? r;
