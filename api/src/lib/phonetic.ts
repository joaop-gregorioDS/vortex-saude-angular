// Chave fonética simplificada para português (consistência de duplicidades – edital: "nomes fonetizados")
export function phoneticWord(w: string): string {
  let s = w.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "");
  if (!s) return "";
  s = s
    .replace(/PH/g, "F").replace(/CH|SH/g, "X").replace(/LH/g, "L").replace(/NH/g, "N")
    .replace(/QU/g, "K").replace(/GU(?=[EI])/g, "G").replace(/C(?=[EI])/g, "S").replace(/Ç/g, "S")
    .replace(/C/g, "K").replace(/Q/g, "K").replace(/W/g, "V").replace(/Y/g, "I").replace(/Z/g, "S")
    .replace(/SS/g, "S").replace(/H/g, "").replace(/(.)\1+/g, "$1");
  // mantém a 1ª letra e remove vogais subsequentes
  return s[0] + s.slice(1).replace(/[AEIOU]/g, "");
}

const STOP = new Set(["DA", "DE", "DO", "DAS", "DOS", "E"]);
export function phoneticKey(name: string): string {
  return name.split(/\s+/).filter((p) => p && !STOP.has(p.toUpperCase())).map(phoneticWord).join(" ");
}
