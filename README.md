# Vortex Saúde — Angular + API

Sistema web de gestão em saúde pública (demonstração). Esta versão reconstrói, em **Angular 22**, um recorte de um protótipo maior: **autenticação e perfis, Pacientes, Regulação (lista de espera), Pronto Atendimento com painel de TV, Agendamento, Central de Medicamentos e Dashboards**. Todos os dados são **fictícios**; não há integração com sistemas oficiais.

| Login e agenda | Grade de horários e agendamento |
|---|---|
| ![Login](docs/01-login.png) | ![Grade](docs/03-grade-horarios.png) |
| **Medicamentos** | **Dashboards** |
| ![Medicamentos](docs/04-medicamentos.png) | ![Dashboards](docs/06-dashboards.png) |
| **Pacientes** | **Regulação** |
| ![Pacientes](docs/07-pacientes.png) | ![Regulação](docs/08-regulacao.png) |
| **Pronto Atendimento** | **Painel de TV** |
| ![Pronto Atendimento](docs/09-pronto-atendimento.png) | ![Painel de TV](docs/10-painel-tv.png) |

## Arquitetura

```
api-dotnet/  ASP.NET Core 10 (minimal APIs) + EF Core + PostgreSQL + JWT
api/         versão anterior em Node.js (Fastify + Prisma), mantida como referência de comportamento
web/   Angular 22 (componentes standalone, signals, rotas lazy, formulários reativos, Vitest, Playwright)
```

- **API REST** (`api-dotnet/VortexSaude.Api/Features`): autenticação com bloqueio por tentativas, perfis por módulo (RBAC), validação de corpo e tratamento central de erros.
- **Regras de negócio** (`api-dotnet/VortexSaude.Api/Domain`): separadas dos endpoints. Concentram as regras de agenda (feriados, bloqueios, cotas, encaixes, retorno, regras por horário/perfil/origem, grupos, convênios), estoque (FEFO, competências, requisições, kits, Portaria 344) e o motor declarativo de gráficos.
- **Angular**: `AuthService` com signals, interceptor JWT (encerra a sessão em 401), guards de rota e de módulo, serviço de API tipado, componentes de gráfico em **SVG puro** (barras, colunas, linha, pizza, indicador), toasts e busca de paciente com debounce.

## Funcionalidades

**Pacientes** — busca por nome/CPF/CNS com paginação; cadastro com validação de CPF e CNS (dígitos verificadores, no cliente e no servidor); **consistência de duplicidades em tempo real** (documento repetido bloqueia; nome fonético + nascimento/mãe alerta e exige confirmação); ficha com histórico de agendamentos e listas; edição de contato; inativação com motivo (bloqueada se há agendamento futuro).

**Pronto Atendimento** — recepção; classificação de risco (Manchester) com validação de sinais vitais; fila ordenada por risco e chegada, com tempo-alvo de cada cor e alerta de atraso; chamada no painel; início e finalização do atendimento (avaliação, conduta e CID-10). A tela atualiza sozinha a cada 15 s.

**Painel de TV** (`/painel`, público e sem login) — tela cheia com a chamada atual, histórico, notícias rotativas e relógio; atualiza a cada 3 s, anuncia só chamadas novas com aviso sonoro e voz em português (Web Speech API, ativada por clique por causa da política de áudio dos navegadores) e mostra **apenas iniciais**, sem dados pessoais.

**Regulação** — fila de espera com posição por prioridade e data, filtros, resumo por especialidade e aviso ao regulador; inscrição com bloqueio de duplicidade; linha do tempo das etapas com dias em cada uma; movimentação por situação (cancelamento exige motivo e observação); critério adicional de prioridade e ordenação pelo regulador; agendamento direto a partir da lista, com baixa automática de listas do mesmo grupo.

**Agendamento** — lista de agendas por período/unidade/especialidade; grade de horários (livre, ocupado, reservado, bloqueado); validação em tempo real com bloqueios e alertas; encaixe; cancelamento com motivo; confirmação/falta/atendido; comprovante com senha única e **código de barras Code 39**; sobras de vagas; grupos de usuários agendados na mesma data; regras por horário (turno, perfil, acesso interno/externo); histórico do usuário.

**Medicamentos** — alertas de estoque mínimo e validade; dispensação com baixa FEFO e receita obrigatória para controlados; entrada de estoque; requisições entre locais com saldo no destino e atendimento parcial; sugestão de requisição de compra; **BMPO, RMNRA e livro de registro** (Portaria 344); abastecimento com dias de cobertura; competências de estoque (fechamento bloqueia movimentações).

**Dashboards** — indicadores por perfil, com filtro de período e unidade, calculados no servidor.

## Como executar

Requisitos: .NET 10 SDK, Node 22+ (para o Angular) e Docker (ou um PostgreSQL local).

```bash
# Banco
docker run -d --name vortex-saude-db -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=esaude postgres:17-alpine

# API (cria o esquema e carrega os dados fictícios na primeira vez)
dotnet run --project api-dotnet/VortexSaude.Api --urls http://localhost:3333

# Web (em outro terminal)
cd web && npm install && npm start   # http://localhost:4200 (proxy /api → 3333)
```

Para recarregar os dados de demonstração: `dotnet run --project api-dotnet/VortexSaude.Api -- seed`. Outra conexão: variável `ConnectionStrings__Saude`.

O login tem duas etapas: senha e um código de 6 dígitos. O segundo fator é **simulado** (não há aplicativo autenticador): o código atual aparece na própria tela.

Usuários de demonstração (senha `Demo@2026`): `admin`, `gestor`, `recepcao`, `regulador`, `farmaceutico`, `medico`.

## Publicação (Docker)

`docker-compose.yml` sobe o PostgreSQL, a API e o Angular (Nginx) com o banco em volume, modo **somente leitura** opcional (`READ_ONLY=true`) e `JWT_SECRET` e `POSTGRES_PASSWORD` obrigatórios. O guia para publicar atrás de Cloudflare Tunnel + Cloudflare Access está em [`deploy/DEPLOY.md`](deploy/DEPLOY.md).

## Testes

```bash
cd api && npm test                    # versão Node: 30+ grupos de regras de negócio e 7 de API HTTP
cd web && npx ng test --watch=false   # unitários (Vitest): gráficos, sessão, interceptor, validadores de CPF/CNS e lógica do painel
cd web && DEPLOY_URL=http://127.0.0.1:8099 npm run test:deploy   # contra os contêineres (docker compose up)
cd web && npx playwright test         # ponta a ponta: login, pacientes, regulação, pronto atendimento com painel de TV, agendamento, medicamentos, dashboards
```

### Equivalência com a versão anterior

`api-dotnet/compare.mjs` executa a mesma sequência de leituras e escritas nas duas APIs, cada uma sobre um clone do mesmo banco (seed + `api-dotnet/compare-fixtures.sql`), e compara status e corpo. A única diferença intencional é a busca por nome, que na .NET ignora maiúsculas (como acontecia com o SQLite).

## Licença

MIT — veja [LICENSE](LICENSE).

## Observações

- Projeto de portfólio: **não é um produto homologado** nem está em uso por qualquer órgão público.
- Os dados (município, unidades, pessoas, estoques) foram inventados para a demonstração.
- Pontos que um produto real exigiria e que não estão aqui: refresh token/cookie httpOnly, trilha de auditoria exposta na interface, integrações oficiais (e-SUS, RNDS, SIGTAP) e conformidade LGPD formal.
