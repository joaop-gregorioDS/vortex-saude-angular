export const onlyDigits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");

export function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}
export function fmtDateTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
}
export function fmtTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
}
export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dateInput = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export function cpfMask(v: string | null | undefined) {
  const d = onlyDigits(v).padStart(11, "0").slice(0, 11);
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function validCPF(raw: string) {
  const c = onlyDigits(raw);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === +c[9] && calc(10) === +c[10];
}

export function genCPF(seed: number) {
  const base = String(100000000 + ((seed * 7919) % 899999999)).slice(0, 9).split("").map(Number);
  const dv = (arr: number[]) => {
    let s = 0;
    arr.forEach((v, i) => (s += v * (arr.length + 1 - i)));
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dv(base), d2 = dv([...base, d1]);
  return [...base, d1, d2].join("");
}

export function ageOf(birth: Date | string) {
  const b = new Date(birth), n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}

export function initials(name: string) {
  return name.trim().split(/\s+/).map((p, i) => (i === 0 ? p : p[0] + ".")).join(" ").toUpperCase().replace(/^(\S{1,3})\S*/, "$1");
}
export function nameInitials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).map((p) => p[0].toUpperCase() + ".").join(" ");
}

export function validatePassword(p: string): string | null {
  if (p.length < 8) return "A senha deve ter no mínimo 8 caracteres.";
  if (!/[A-Za-z]/.test(p)) return "A senha deve conter letras.";
  if (!/\d/.test(p)) return "A senha deve conter números.";
  if (!/[^A-Za-z0-9]/.test(p)) return "A senha deve conter símbolos (ex.: @ # $ !).";
  return null;
}
