import { db, getSetting } from "./db";

export type PanelConfig = { title: string; template: string; news: string[]; newsSeconds: number; color: string; showInitialsOnly: boolean; sectors: string[] };
export const DEFAULT_PANEL: PanelConfig = {
  title: "Pronto Atendimento", template: "{iniciais}, dirija-se ao {setor}", newsSeconds: 8, color: "#e11d48", showInitialsOnly: true,
  news: ["Vacinação contra a gripe: procure sua unidade de saúde.", "Mantenha o cartão SUS atualizado.", "Dengue: elimine água parada em casa."],
  sectors: ["Triagem", "Consultório 1", "Consultório 2", "Sala de Medicação", "Odontologia", "Recepção"],
};
export async function getPanelConfig(): Promise<PanelConfig> {
  try { return { ...DEFAULT_PANEL, ...JSON.parse(await getSetting("panel.config", "{}")) }; } catch { return DEFAULT_PANEL; }
}
export async function recentCalls(n = 8) { return db.panelCall.findMany({ orderBy: { calledAt: "desc" }, take: n }); }
