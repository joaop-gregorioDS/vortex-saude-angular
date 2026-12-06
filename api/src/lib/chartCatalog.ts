import type { Spec, Measure, Source, ChartKind } from "./chartEngine";
import { getSetting } from "./db";

/** Catálogo declarativo dos gráficos do edital (Anexo I, Painéis/BI). Cada gráfico lista os requisitos que atende. */

const CNT: Measure = { name: "Quantidade", fn: "count" };
const sum = (f: string, name: string): Measure => ({ name, fn: "sum", f });
const avg = (f: string, name: string): Measure => ({ name, fn: "avg", f });
const PCT: Measure = { name: "% de faltas", fn: "pct", flag: "absent", base: "base" };
const DIST: Measure = { name: "Usuários distintos", fn: "distinct" };

const specs: Spec[] = [];
function add(id: string, dash: string, title: string, source: Source, groupBy: string[], kind: ChartKind, req: number[], measures: Measure[] = [CNT], extra: Partial<Spec> = {}) {
  specs.push({ id, dash, title, source, groupBy, kind, req, measures, ...extra });
}

/* ------------------------ Agendamentos e movimentações ------------------------ */
add("ag-ym-consultas", "agenda", "Agendamentos de consultas por anos e meses", "agend", ["ym"], "line", [1322], [CNT], { rowFilter: "consultaValida", drill: ["specialty", "unit", "professional", "sex", "status"] });
add("ag-origem", "agenda", "Agendamentos por unidade de origem", "agend", ["origin"], "bars", [1324], [CNT], { rowFilter: "valido" });
add("ag-unidade", "agenda", "Agendamentos por unidade de saúde", "agend", ["unit"], "bars", [1325], [CNT], { rowFilter: "valido" });
add("fila-esp-aguardando", "agenda", "Especialidades aguardando atendimento", "fila", ["specialty"], "bars", [1326], [CNT], { rowFilter: "consultaAberta" });
add("fila-esp-mais", "agenda", "Especialidades com mais usuários aguardando atendimento", "fila", ["specialty"], "bars", [1327], [DIST], { rowFilter: "consultaAberta", top: 8 });
add("fila-exame-prio", "agenda", "Exames aguardando atendimento por prioridades", "fila", ["priority"], "columns", [1330], [CNT], { rowFilter: "exameAberta" });
add("fila-exame-mais", "agenda", "Exames com mais usuários aguardando atendimento", "fila", ["procedure"], "bars", [1331], [DIST], { rowFilter: "exameAberta" });
add("fila-exame-proc", "agenda", "Exames e procedimentos aguardando atendimento da lista de espera", "fila", ["procedure"], "bars", [1332], [CNT], { rowFilter: "naoConsulta" });
add("perm-situacao", "agenda", "Média de permanência por situação", "fila", ["situation"], "bars", [1334, 1340], [avg("days", "Dias")], { unit: " d" });
add("perm-exame-situacao", "agenda", "Média de permanência dos exames por situação", "fila", ["situation"], "bars", [1335], [avg("days", "Dias")], { rowFilter: "exameFila", unit: " d" });
add("perm-especialidade", "agenda", "Média de permanência por especialidades", "fila", ["specialty"], "bars", [1336], [avg("days", "Dias")], { unit: " d" });
add("perm-exames", "agenda", "Média de permanência por exames", "fila", ["procedure"], "bars", [1337], [avg("days", "Dias")], { rowFilter: "exameFila", unit: " d" });
add("perm-prioridade", "agenda", "Média de permanência por prioridade", "fila", ["priority"], "columns", [1338], [avg("days", "Dias")], { unit: " d" });
add("perm-sexo", "agenda", "Média de permanência por sexo do usuário", "fila", ["sex"], "pie", [1339], [avg("days", "Dias")], { unit: " d" });
add("mov-especialidade", "agenda", "Movimentações conforme especialidades", "mov", ["specialty"], "bars", [1341]);
add("mov-exames", "agenda", "Movimentações conforme os exames solicitados", "mov", ["procedure"], "bars", [1342], [CNT], { rowFilter: "exame" });
add("mov-ym", "agenda", "Movimentações por anos e meses conforme as datas das movimentações", "mov", ["ym"], "line", [1343]);
add("mov-origem", "agenda", "Movimentações por unidade de origem", "mov", ["origin"], "bars", [1344]);
add("mov-operador", "agenda", "Movimentações realizadas pelos operadores", "mov", ["operator"], "bars", [1345]);
add("mov-semana", "agenda", "Movimentações realizadas por dia da semana", "mov", ["weekday"], "columns", [1346]);
add("fila-prioridade", "agenda", "Prioridades das solicitações", "fila", ["priority"], "columns", [1347], [CNT], { rowFilter: "aberta" });
add("ag-exames-ym", "agenda", "Quantidade de exames agendados por anos e meses", "agend", ["ym"], "line", [1348], [CNT], { rowFilter: "exameValido" });
add("mov-situacao", "agenda", "Quantidade de registros conforme movimentação das etapas", "mov", ["situation"], "bars", [1349]);
add("fila-ym-situacao", "agenda", "Quantidade de usuários na lista conforme a data da solicitação e situação atual (ano x mês)", "fila", ["ym", "situation"], "columns", [1351], [DIST], { top: 24, drill: ["specialty", "priority", "origin"] });
add("fila-exame-situacao", "agenda", "Situação dos exames cadastrados na lista", "fila", ["situation"], "pie", [1352], [CNT], { rowFilter: "exameFila" });

/* ------------------------ Agendamentos: quantidades e valores ------------------------ */
add("fin-situacao", "financeiro", "Solicitações por situação", "fila", ["situation"], "pie", [1482]);
add("fin-consultas-ano", "financeiro", "Total de agendamentos de consultas por ano", "agend", ["year"], "columns", [1483], [CNT], { rowFilter: "consultaValida" });
add("fin-esp", "financeiro", "Total de agendamentos por especialidades (quantidades e valores)", "agend", ["specialty"], "bars", [1484], [CNT, sum("value", "Valor (R$)")], { rowFilter: "valido" });
add("fin-prof", "financeiro", "Total de agendamentos por profissionais (quantidades e valores)", "agend", ["professional"], "bars", [1485], [CNT, sum("value", "Valor (R$)")], { rowFilter: "valido" });
add("fin-exames-ano", "financeiro", "Total de exames agendados por ano", "agend", ["year"], "columns", [1486], [CNT], { rowFilter: "exameValido" });
add("fin-exames-aguardando", "financeiro", "Total de exames aguardando atendimento", "fila", [], "value", [1487], [CNT], { rowFilter: "exameAberta" });
add("fin-exames-lista-ym", "financeiro", "Total de exames na lista conforme a data da solicitação e situação atual", "fila", ["ym", "situation"], "columns", [1488], [CNT], { rowFilter: "exameFila", top: 24 });
add("fin-usuarios-aguardando", "financeiro", "Total de usuários aguardando atendimento", "fila", [], "value", [1489], [DIST], { rowFilter: "aberta" });
add("fin-total-ano-valor", "financeiro", "Total por ano (financeiro)", "agend", ["year"], "columns", [1490], [sum("value", "Valor (R$)")], { rowFilter: "valido" });
add("fin-total-ano-qtd", "financeiro", "Total por ano (quantidade)", "agend", ["year"], "columns", [1491], [CNT], { rowFilter: "valido" });
add("fin-valor-consultas-ano", "financeiro", "Valor total dos agendamentos de consultas por ano", "agend", ["year"], "columns", [1492], [sum("value", "Valor (R$)")], { rowFilter: "consultaValida" });
add("fin-valor-exames-ano", "financeiro", "Valor total dos exames agendados por ano", "agend", ["year"], "columns", [1493], [sum("value", "Valor (R$)")], { rowFilter: "exameValido" });
add("fin-valor-exames-ym", "financeiro", "Valores dos exames agendados por anos e meses", "agend", ["ym"], "line", [1495], [sum("value", "Valor (R$)")], { rowFilter: "exameValido" });
add("fin-ym-valor", "financeiro", "Agendamentos por anos e meses (financeiro)", "agend", ["ym"], "line", [1323], [sum("value", "Valor (R$)")], { rowFilter: "valido" });

/* ------------------------ Absenteísmo ------------------------ */
add("abs-fora-basica", "absenteismo", "Absenteísmo de consultas exceto na rede básica de saúde", "agend", ["unit"], "bars", [1467], [PCT], { rowFilter: "foraBasica" });
add("abs-tipo-unidade", "absenteismo", "Absenteísmo de consultas por tipo de unidade de saúde", "agend", ["unitType"], "columns", [1468], [PCT], { rowFilter: "consultaBase" });
add("abs-geral", "absenteismo", "Absenteísmo de consultas (visão geral)", "agend", [], "value", [1469], [PCT], { rowFilter: "consultaBase" });
add("abs-especialidade", "absenteismo", "Percentual de absenteísmo por especialidades dos atendimentos", "agend", ["specialty"], "bars", [1473], [PCT], { rowFilter: "consultaBase" });
add("abs-exames", "absenteismo", "Percentual de absenteísmo por exames", "agend", ["procedure"], "bars", [1474], [PCT], { rowFilter: "exameBase" });
add("abs-grupo-exames", "absenteismo", "Percentual de absenteísmo por grupos dos exames", "agend", ["procGroup"], "bars", [1475], [PCT], { rowFilter: "exameBase" });
add("abs-unidade", "absenteismo", "Percentual de absenteísmo por unidades de saúde de atendimento", "agend", ["unit"], "bars", [1476], [PCT], { rowFilter: "base" });
add("abs-consultas-ym", "absenteismo", "Percentual do absenteísmo de consultas por anos e meses", "agend", ["ym"], "line", [1477], [PCT], { rowFilter: "consultaBase" });
add("abs-exames-ym", "absenteismo", "Percentual do absenteísmo de exames por anos e meses", "agend", ["ym"], "line", [1478], [PCT], { rowFilter: "exameBase" });
add("abs-situacao", "absenteismo", "Situação do agendamento x absenteísmo", "agend", ["status"], "pie", [1479], [CNT], { rowFilter: "valido" });

/* ------------------------ Indicadores clínicos ------------------------ */
add("cli-prazo", "clinicos", "Atendimentos conforme o prazo da classificação", "atend", ["prazo"], "pie", [1434]);
add("cli-ym", "clinicos", "Atendimentos por anos x meses", "atend", ["ym"], "line", [1435]);
add("cli-risco-prazo", "clinicos", "Atendimentos por classificação e atendimento no prazo classificado", "atend", ["risk", "prazo"], "columns", [1436], [CNT], { top: 20 });
add("cli-prof-risco", "clinicos", "Atendimentos por profissionais conforme classificação de risco", "atend", ["professional", "risk"], "bars", [1437], [CNT], { top: 15 });
add("cli-unidade-risco", "clinicos", "Atendimentos por unidade de atendimento conforme classificação de risco", "atend", ["unit", "risk"], "bars", [1438], [CNT], { top: 15 });
add("cli-esp-ano", "clinicos", "Especialidades que realizam atendimentos por ano", "atend", ["specialty", "year"], "bars", [1440], [CNT], { top: 15 });
add("cli-odonto-ym", "clinicos", "Procedimentos odontológicos por anos e meses", "atend", ["ym"], "line", [1449, 1390], [CNT], { rowFilter: "odonto" });
add("cli-odonto-faixa", "clinicos", "Procedimentos odontológicos realizados por faixa etária e sexo do usuário", "atend", ["ageSex"], "columns", [1450], [CNT], { rowFilter: "odonto", top: 20 });
add("cli-odonto-prof", "clinicos", "Profissionais por procedimentos odontológicos realizados", "atend", ["professional"], "bars", [1457], [CNT], { rowFilter: "odonto" });
add("cli-proc", "clinicos", "Procedimentos realizados", "atend", ["procedure"], "bars", [1451], [CNT]);
add("cli-proc-ano", "clinicos", "Procedimentos realizados por ano", "atend", ["year"], "columns", [1452]);
add("cli-proc-ym", "clinicos", "Procedimentos realizados por anos e meses", "atend", ["ym"], "line", [1453]);
add("cli-proc-cbo", "clinicos", "Procedimentos realizados por CBOS", "atend", ["cbo"], "bars", [1454]);
add("cli-proc-unidade", "clinicos", "Procedimentos realizados por unidade de atendimento", "atend", ["unit"], "bars", [1456]);
add("cli-prof-ano", "clinicos", "Profissionais que realizam atendimentos por ano", "atend", ["professional", "year"], "bars", [1458], [CNT], { top: 15 });
add("cli-total", "clinicos", "Total de atendimentos", "atend", [], "value", [1461]);
add("cli-esp", "clinicos", "Total de atendimentos por especialidade do profissional", "atend", ["specialty"], "bars", [1462]);
add("cli-risco", "clinicos", "Total de atendimentos por nível da classificação de riscos", "atend", ["risk"], "columns", [1463]);
add("cli-prof", "clinicos", "Total de atendimentos por profissional de atendimento", "atend", ["professional"], "bars", [1464]);
add("cli-turno-prazo", "clinicos", "Total de atendimentos por turno de atendimento e atendimento no tempo classificado", "atend", ["shift", "prazo"], "columns", [1465], [CNT], { top: 12 });
add("cli-unidade", "clinicos", "Total de atendimentos por unidade de saúde de atendimento", "atend", ["unit"], "bars", [1389]);

/* ------------------------ Assistência farmacêutica ------------------------ */
add("far-ent-ym", "farmacia", "Quantidade de insumos das entradas de insumos por anos e meses", "entrada", ["ym"], "line", [1400], [sum("qty", "Quantidade")]);
add("far-ent-itens", "farmacia", "Principais insumos movimentados nas entradas de insumos", "entrada", ["item"], "bars", [1401, 1405], [sum("qty", "Quantidade")]);
add("far-ent-unidade", "farmacia", "Principais movimentações de entradas de insumos por unidades de atendimento", "entrada", ["unit"], "bars", [1402], [CNT]);
add("far-ent-valor", "farmacia", "Insumos movimentados nas entradas por valor financeiro", "entrada", ["item"], "bars", [1404], [sum("value", "Valor (R$)")]);
add("far-sai-ym", "farmacia", "Quantidade de insumos das saídas de insumos por anos e meses", "saida", ["ym"], "line", [1406, 1409], [sum("qty", "Quantidade")]);
add("far-sai-tipo", "farmacia", "Insumos dispensados por tipo de saída e operação de saída", "saida", ["reason"], "pie", [1407], [sum("qty", "Quantidade")]);
add("far-sai-unidade", "farmacia", "Insumos dispensados por unidade de atendimento", "saida", ["unit"], "bars", [1410], [sum("qty", "Quantidade")]);
add("far-sai-grupo", "farmacia", "Insumos dispensados por grupo do insumo", "saida", ["group"], "bars", [1411], [sum("qty", "Quantidade")]);
add("far-usuarios", "farmacia", "Quantidade total de usuários atendidos", "saida", [], "value", [1412], [DIST]);
add("far-qtd", "farmacia", "Quantidade total de insumos dispensados", "saida", [], "value", [1413], [sum("qty", "Quantidade")]);
add("far-valor", "farmacia", "Valor total dos insumos dispensados", "saida", [], "value", [1414], [sum("value", "Valor (R$)")], { unit: "" });
add("far-usuarios-mes", "farmacia", "Quantidade de usuários atendidos (média mensal)", "saida", [], "value", [1415], [{ name: "Média mensal", fn: "perMonth", f: "one" }], { note: "Média = registros de dispensação do período ÷ meses do período (aproximação por dispensação)." });
add("far-qtd-mes", "farmacia", "Quantidade dos insumos dispensados (média mensal)", "saida", [], "value", [1416], [{ name: "Média mensal", fn: "perMonth", f: "qty" }]);
add("far-valor-mes", "farmacia", "Valor dos insumos dispensados (média mensal)", "saida", [], "value", [1417], [{ name: "Média mensal (R$)", fn: "perMonth", f: "value" }]);
add("far-usuarios-dia", "farmacia", "Quantidade de usuários atendidos (média diária)", "saida", [], "value", [1418], [{ name: "Média diária", fn: "perDay", f: "one" }], { note: "Média = registros de dispensação do período ÷ dias do período (aproximação por dispensação)." });
add("far-qtd-dia", "farmacia", "Quantidade dos insumos dispensados (média diária)", "saida", [], "value", [1419], [{ name: "Média diária", fn: "perDay", f: "qty" }]);
add("far-valor-dia", "farmacia", "Valor dos insumos dispensados (média diária)", "saida", [], "value", [1420], [{ name: "Média diária (R$)", fn: "perDay", f: "value" }]);
add("far-estoque", "farmacia", "Quantidade de insumos em estoque", "lotes", [], "value", [1421], [sum("qty", "Quantidade")], { noPeriod: true, rowFilter: "inStock" });
add("far-avencer", "farmacia", "Quantidade de insumos a vencer (próximos 90 dias)", "lotes", [], "value", [1422], [sum("qty", "Quantidade")], { noPeriod: true, rowFilter: "expiring90" });
add("far-unid-estoque", "farmacia", "Unidades de saúde com maiores quantidades em estoque", "lotes", ["unit"], "bars", [1424], [sum("qty", "Quantidade")], { noPeriod: true, rowFilter: "inStock" });
add("far-unid-avencer", "farmacia", "Unidades de saúde com maiores quantidades a vencer (em 90 dias)", "lotes", ["unit"], "bars", [1425], [sum("qty", "Quantidade")], { noPeriod: true, rowFilter: "expiring90" });
add("far-vencidos-valor", "farmacia", "Valor total dos insumos vencidos com saldo em estoque", "lotes", [], "value", [1423], [sum("value", "Valor (R$)")], { noPeriod: true, rowFilter: "expired" });
add("far-unid-vencidos", "farmacia", "Unidades de saúde com maiores insumos vencidos em estoque", "lotes", ["unit"], "bars", [1426], [sum("qty", "Quantidade")], { noPeriod: true, rowFilter: "expired" });

/* ------------------------ Vacinação ------------------------ */
add("vac-ym", "vacinas", "Vacinas registradas por anos e meses", "vac", ["ym"], "line", [1367]);
add("vac-total", "vacinas", "Total de vacinas registradas", "vac", [], "value", [1368]);
add("vac-unidade", "vacinas", "Total de vacinas aplicadas por unidade de saúde de atendimento", "vac", ["unit"], "bars", [1370]);
add("vac-tipo", "vacinas", "Total de vacinas aplicadas por tipo de vacinas", "vac", ["vaccine"], "bars", [1371]);
add("vac-sexo", "vacinas", "Vacinas por sexo do usuário", "vac", ["sex"], "pie", [1372]);
add("vac-gestantes", "vacinas", "Vacinas em gestantes", "vac", [], "value", [1373], [CNT], { rowFilter: "gestante" });
add("vac-puerperas", "vacinas", "Vacinas em puérperas", "vac", [], "value", [1374], [CNT], { rowFilter: "puerpera" });
add("vac-viajantes", "vacinas", "Vacinas em viajantes", "vac", [], "value", [1375], [CNT], { rowFilter: "viajante" });
add("vac-grupo", "vacinas", "Vacinas aplicadas por grupo de atendimento", "vac", ["group"], "bars", [1377]);

/* ------------------------ Monitoramento de operadores ------------------------ */
add("op-cadastros", "operadores", "Cadastros de operadores", "operadores", ["role"], "bars", [1380], [CNT], { noPeriod: true });
add("op-situacao", "operadores", "Total de operadores por situação (Ativo e Inativo)", "operadores", ["situation"], "pie", [1381], [CNT], { noPeriod: true });
add("op-acessos-mes", "operadores", "Quantidade de acessos por mês (até os últimos 06 meses)", "acessos", ["ym"], "line", [1383], [CNT], { rowFilter: "success" });
add("op-acessos-hora", "operadores", "Quantidade de acessos por hora e mês (até os últimos 06 meses)", "acessos", ["ym", "hour"], "columns", [1384], [CNT], { rowFilter: "success", top: 30 });
add("op-operadores-hora", "operadores", "Quantidade de operadores que acessaram o sistema por hora e mês (até os últimos 06 meses)", "acessos", ["ym", "hour"], "columns", [1385], [DIST], { rowFilter: "success", top: 30 });

/* ------------------------ Indicadores populacionais ------------------------ */
const P = { noPeriod: true } as const;
add("pop-total", "populacional", "Total de usuários cadastrados no sistema", "pacientes", [], "value", [1509], [CNT], P);
add("pop-sexo", "populacional", "Total de usuários cadastrados por sexo", "pacientes", ["sex"], "pie", [1510], [CNT], P);
add("pop-bairro", "populacional", "Usuários cadastrados por bairros dos endereços", "pacientes", ["district"], "bars", [1511], [CNT], P);
add("pop-faixa-sexo", "populacional", "Usuários cadastrados por faixa etária e sexo", "pacientes", ["ageSex"], "columns", [1512], [CNT], { ...P, top: 30 });
add("pop-dm", "populacional", "Total de usuários cadastrados com diabetes mellitus", "pacientes", [], "value", [1514], [CNT], { ...P, rowFilter: "diabetes", note: "Identificado pelo CID-10 (E10–E14) registrado nos atendimentos finalizados." });
add("pop-dm-faixa", "populacional", "Usuários cadastrados com diabetes mellitus por faixa etária", "pacientes", ["ageBand"], "columns", [1515, 1517], [CNT], { ...P, rowFilter: "diabetes", note: "Identificado pelo CID-10 (E10–E14) registrado nos atendimentos finalizados." });
add("pop-has", "populacional", "Total de usuários cadastrados com hipertensão", "pacientes", [], "value", [1516], [CNT], { ...P, rowFilter: "hipertensao", note: "Identificado pelo CID-10 (I10–I15) registrado nos atendimentos finalizados." });
add("pop-has-faixa", "populacional", "Usuários cadastrados com hipertensão arterial por faixa etária", "pacientes", ["ageBand"], "columns", [1518], [CNT], { ...P, rowFilter: "hipertensao", note: "Identificado pelo CID-10 (I10–I15) registrado nos atendimentos finalizados." });
add("pop-gest", "populacional", "Total de gestantes cadastradas", "pacientes", [], "value", [1519], [CNT], { ...P, rowFilter: "gestantePac", note: "Identificada pelo CID-10 (Z34, O00–O99) registrado nos atendimentos finalizados." });
add("pop-gest-faixa", "populacional", "Gestantes cadastradas por faixa etária", "pacientes", ["ageBand"], "columns", [1520], [CNT], { ...P, rowFilter: "gestantePac", note: "Identificada pelo CID-10 (Z34, O00–O99) registrado nos atendimentos finalizados." });
;
/* ------------------------ Onda 23: exames, linhas de cuidado, CPOD, famílias e faturamento de prestadores ------------------------ */
add("ag-exames-unidade", "agenda", "Exames agendados e autorizados por unidade de saúde de atendimento", "agend", ["unit"], "bars", [1328], [CNT], { rowFilter: "exameValido" });
add("ag-exames-origem", "agenda", "Exames agendamentos e autorizações por unidade de origem", "agend", ["origin"], "bars", [1329], [CNT], { rowFilter: "exameValido" });
add("ag-exames-mais", "agenda", "Exames mais agendados e autorizados", "agend", ["procedure"], "bars", [1333], [CNT], { rowFilter: "exameValido", top: 10 });
add("fin-exames-valores", "financeiro", "Valores dos exames agendados e autorizados", "agend", ["procedure"], "bars", [1494], [sum("value", "Valor (R$)")], { rowFilter: "exameValido", top: 10 });
const XN = { note: "A data considerada é a da solicitação do exame; o resultado lançado marca o exame como realizado (a data do resultado não é registrada)." };
add("ex-situacao", "exames", "Situação dos exames dos usuários", "exames", ["situation"], "pie", [1356], [CNT], XN);
add("ex-total", "exames", "Total de exames realizados", "exames", [], "value", [1360], [CNT], { rowFilter: "realizado", ...XN });
add("ex-usuarios", "exames", "Total de usuários atendidos com exames realizados", "exames", [], "value", [1358], [DIST], { rowFilter: "realizado", ...XN });
add("ex-lista", "exames", "Exames realizados", "exames", ["procedure"], "bars", [1361], [CNT], { rowFilter: "realizado", ...XN });
add("ex-unidade", "exames", "Exames realizados por unidade de atendimento", "exames", ["unit"], "bars", [1363], [CNT], { rowFilter: "realizado", ...XN });
add("ex-ym", "exames", "Total de exames realizados por anos e meses", "exames", ["ym"], "line", [1359, 1364], [CNT], { rowFilter: "realizado", ...XN });
add("cli-esp-odonto", "clinicos", "Especialidades por procedimentos odontológicos realizados", "atend", ["specialty"], "bars", [1439], [CNT], { rowFilter: "odonto" });
add("cli-cpod", "clinicos", "Índice CPOD médio por faixa etária", "odonto", ["ageBand"], "columns", [1442], [avg("cpod", "CPOD médio")], { noPeriod: true, note: "CPOD = dentes cariados + perdidos (ausentes ou com extração indicada) + obturados, pela última situação diagnosticada em cada dente do odontograma." });
add("cli-linha-materna", "clinicos", "Linha de cuidado materna", "programas", ["situation"], "pie", [1443], [CNT], { rowFilter: "materna", note: "Inscrições nos programas com formulário de pré-natal (SISPRENATAL)." });
add("cli-linha-crianca", "clinicos", "Linha de cuidado criança", "programas", ["situation"], "pie", [1444], [CNT], { rowFilter: "crianca", note: "Inscrições nos programas com formulário de saúde da criança." });
add("cli-linha-hiperdia", "clinicos", "Linha de cuidado do hipertenso/diabético", "programas", ["situation"], "pie", [1446], [CNT], { rowFilter: "hiperdia", note: "Inscrições nos programas com formulário HIPERDIA." });
add("far-ent-valores", "farmacia", "Movimentações das entradas de insumos por quantidade e valores das operações", "entrada", ["ym"], "line", [1403], [sum("qty", "Quantidade"), sum("value", "Valor (R$)")]);
add("far-sai-resumo", "farmacia", "Resumo geral das saídas de insumos", "saida", ["reason"], "bars", [1408], [sum("qty", "Quantidade"), sum("value", "Valor (R$)"), { name: "Operações", fn: "count" }]);
add("op-situacao-papel", "operadores", "Total de operadores por situação e perfil de acesso", "operadores", ["situation", "role"], "columns", [1382], [CNT], { noPeriod: true });
add("pop-familias-equipe", "populacional", "Total de famílias cadastradas conforme as equipes de saúde", "familias", ["team"], "bars", [1513], [CNT], { noPeriod: true, note: "Família → domicílio → microárea → área → equipe da área (primeira equipe ativa por INE)." });
const FN = { rowFilter: "prestador", note: "Somente faturas de prestadores; o convênio e a fonte de recurso vêm do contrato da fatura." };
add("fat-convenio", "faturamento", "Faturamento de prestadores por convênio", "faturas", ["covenant"], "bars", [1470], [sum("total", "Valor (R$)")], FN);
add("fat-fonte", "faturamento", "Faturamento de prestadores por fonte de recurso", "faturas", ["fund"], "bars", [1471], [sum("total", "Valor (R$)")], FN);
add("fat-competencia", "faturamento", "Faturamento de prestador por competência", "faturas", ["competence"], "columns", [1472], [sum("total", "Valor (R$)")], FN);

export const SPECS: Spec[] = specs;
export const specById = (id: string) => SPECS.find((s) => s.id === id);

export const DASH_GROUPS = [
  { id: "agenda", title: "Agendamentos e movimentações", menu: "Regulação e agendamento" },
  { id: "financeiro", title: "Agendamentos: quantidades e valores", menu: "Regulação e agendamento" },
  { id: "absenteismo", title: "Absenteísmo", menu: "Regulação e agendamento" },
  { id: "clinicos", title: "Indicadores clínicos e atendimentos", menu: "Atendimento" },
  { id: "farmacia", title: "Assistência farmacêutica", menu: "Insumos" },
  { id: "vacinas", title: "Vacinação", menu: "Saúde coletiva" },
  { id: "populacional", title: "Indicadores populacionais", menu: "Saúde coletiva" },
  { id: "exames", title: "Indicadores dos exames realizados", menu: "Atendimento" },
  { id: "faturamento", title: "Faturamento de prestadores", menu: "Regulação e agendamento" },
  { id: "operadores", title: "Monitoramento de operadores", menu: "Administração" },
] as const;
export type DashId = (typeof DASH_GROUPS)[number]["id"];
export const DEFAULT_ACCESS: Record<string, string[]> = {
  agenda: ["ADMIN", "GESTOR", "REGULADOR"], financeiro: ["ADMIN", "GESTOR"], absenteismo: ["ADMIN", "GESTOR", "REGULADOR"], clinicos: ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO"],
  farmacia: ["ADMIN", "GESTOR", "FARMACEUTICO"], vacinas: ["ADMIN", "GESTOR", "ENFERMEIRO"], populacional: ["ADMIN", "GESTOR"], operadores: ["ADMIN"],
  exames: ["ADMIN", "GESTOR", "MEDICO", "ENFERMEIRO"], faturamento: ["ADMIN", "GESTOR"],
};

type Json = Record<string, string[]>;
async function readJson(key: string): Promise<Json> { try { return JSON.parse(await getSetting(key, "{}")); } catch { return {}; } }
export async function dashAccess(): Promise<Json> { return { ...DEFAULT_ACCESS, ...(await readJson("dash.access")) }; }
/** Dashboards liberados: por perfil (padrão) ou por operador (exceção individual: acrescenta ou remove). */
export async function dashesFor(user: { id: string; role: string }) {
  const [acc, ops] = await Promise.all([dashAccess(), readJson("dash.operator")]);
  const byRole = DASH_GROUPS.filter((d) => user.role === "ADMIN" || acc[d.id]?.includes(user.role)).map((d) => d.id as string);
  const ov = ops[user.id];
  if (!ov) return byRole;
  return DASH_GROUPS.map((d) => d.id as string).filter((id) => ov.includes(id) || (byRole.includes(id) && !ov.includes(`-${id}`)));
}
/** Gráficos ocultos por perfil (permissão no nível do gráfico). */
export async function chartsFor(user: { role: string }, dashId: string) {
  const hidden = await readJson("dash.chartHidden");
  return SPECS.filter((s) => s.dash === dashId && (user.role === "ADMIN" || !hidden[s.id]?.includes(user.role)));
}
export function menuGroups(ids: string[]) {
  const m = new Map<string, { id: string; title: string }[]>();
  for (const d of DASH_GROUPS) if (ids.includes(d.id)) m.set(d.menu, [...(m.get(d.menu) ?? []), { id: d.id, title: d.title }]);
  return [...m.entries()].map(([menu, items]) => ({ menu, items }));
}

/** Atalhos da tela inicial: os primeiros dashboards liberados ao usuário. */
export async function shortcutsFor(user: { id: string; role: string }, n = 4) {
  const ids = await dashesFor(user);
  return DASH_GROUPS.filter((d) => ids.includes(d.id)).slice(0, n).map((d) => ({ id: d.id, title: d.title, href: `/dashboards?d=${d.id}` }));
}
