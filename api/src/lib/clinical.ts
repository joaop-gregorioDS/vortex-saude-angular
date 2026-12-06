// Protocolo de Manchester (classificação de risco): cor, nome e tempo-alvo de espera em minutos.
export const RISK: Record<number, { name: string; color: string; text: string; maxWait: number }> = {
  1: { name: "Vermelho · Emergência", color: "#dc2626", text: "#fff", maxWait: 0 },
  2: { name: "Laranja · Muito urgente", color: "#f97316", text: "#fff", maxWait: 10 },
  3: { name: "Amarelo · Urgente", color: "#facc15", text: "#422006", maxWait: 60 },
  4: { name: "Verde · Pouco urgente", color: "#16a34a", text: "#fff", maxWait: 120 },
  5: { name: "Azul · Não urgente", color: "#2563eb", text: "#fff", maxWait: 240 },
};

// Amostra de CID-10 mais frequente na atenção básica/PA (para busca no prontuário).
export const CID: [string, string][] = [
  ["I10", "Hipertensão essencial (primária)"], ["E11", "Diabetes mellitus não-insulino-dependente"], ["J06.9", "Infecção aguda das vias aéreas superiores"],
  ["J11", "Influenza (gripe) por vírus não identificado"], ["J45", "Asma"], ["K29.7", "Gastrite não especificada"], ["M54.5", "Dor lombar baixa"],
  ["R51", "Cefaleia"], ["R50.9", "Febre não especificada"], ["A09", "Diarreia e gastroenterite de origem infecciosa presumível"],
  ["N39.0", "Infecção do trato urinário de localização não especificada"], ["F41.1", "Ansiedade generalizada"], ["F32", "Episódio depressivo"],
  ["Z00.0", "Exame médico geral"], ["Z34", "Supervisão de gravidez normal"], ["Z76.0", "Emissão de prescrição de repetição"], ["L30.9", "Dermatite não especificada"],
  ["H10", "Conjuntivite"], ["S93.4", "Entorse e distensão do tornozelo"], ["T14.1", "Ferimento de região não especificada do corpo"],
  ["U07.1", "COVID-19 (vírus identificado)"], ["A90", "Dengue (dengue clássico)"], ["B34.9", "Infecção viral não especificada"], ["K02", "Cárie dentária"],
  ["K04", "Doenças da polpa e dos tecidos periapicais"], ["E66", "Obesidade"], ["E78", "Distúrbios do metabolismo de lipoproteínas"], ["I20", "Angina pectoris"],
];

export type Vitals = { pa?: string; fc?: string; fr?: string; temp?: string; sat?: string; peso?: string; altura?: string; dor?: string; perimetroCefalico?: string; cintura?: string; quadril?: string; glicemia?: string; glasgow?: string; tfg?: string; vulnerabilidade?: string };
export const parseVitals = (v: string | null): Vitals => { try { return v ? JSON.parse(v) : {}; } catch { return {}; } };
export const imc = (v: Vitals) => { const p = parseFloat(v.peso ?? ""), a = parseFloat(v.altura ?? "") / 100; return p && a ? +(p / (a * a)).toFixed(1) : null; };

export type RxItem = { itemId?: string; item: string; dose?: string; posology: string; qty: number; kind?: "MEDICAMENTO" | "SOLUCAO" | "NEBULIZACAO" };
export const parseRx = (s: string): RxItem[] => { try { return JSON.parse(s); } catch { return []; } };
