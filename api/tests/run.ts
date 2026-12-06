import { run as apiTests } from "./api";
import { run as agendamento2 } from "./evidence/agendamento2";
import { run as agendamento3 } from "./evidence/agendamento3";
import { run as agendamento4 } from "./evidence/agendamento4";
import { run as agendamento5 } from "./evidence/agendamento5";
import { run as medicamentos } from "./evidence/medicamentos";
import { getResults } from "./evidence/harness";

/** Executa as regras de negócio (evidências herdadas do protótipo) e os testes HTTP da API. */
async function main() {
  console.log("Regras de negócio:"); await agendamento2(); await agendamento3(); await agendamento4(); await agendamento5(); await medicamentos();
  console.log("API HTTP:"); await apiTests();
  const res = getResults(), bad = res.filter((r) => !r.ok);
  console.log(`\n${res.length - bad.length} grupos aprovados, ${bad.length} falharam.`); process.exit(bad.length ? 1 : 0);
}
main();
