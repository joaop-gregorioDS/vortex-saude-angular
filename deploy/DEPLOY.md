# Publicar no homelab (Docker + Cloudflare Tunnel + Cloudflare Access)

Endereço previsto: **https://labs-appsaude.vortexsoftware.tech** — ambiente de demonstração **somente leitura**, atrás do **Cloudflare Access**.

```
Navegador → Cloudflare (HTTPS + Access) → cloudflared (túnel) → [Caddy] → appsaude-web (Nginx) → appsaude-api (ASP.NET Core) → appsaude-db (PostgreSQL)
```

A API não é publicada: só o Nginx (`appsaude-web`) fica acessível, e o Nginx encaminha `/api` pela rede interna do Docker. O navegador enxerga uma única origem, então não há CORS.

## 1. Subir os contêineres

```bash
git clone https://github.com/joaop-gregorioDS/vortex-saude-angular.git && cd vortex-saude-angular
cp .env.deploy.example .env
sed -i "s/^JWT_SECRET=.*/JWT_SECRET=$(openssl rand -hex 32)/" .env
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
docker network ls                                         # descubra a rede onde estão o Caddy e o cloudflared
# ajuste PROXY_NETWORK no .env para o nome dessa rede (padrão: proxy)
docker compose up -d --build
docker compose ps                                         # db, api e web devem ficar "healthy"
```

- `READ_ONLY=true` (padrão): login e consultas liberados; qualquer criação, alteração ou cancelamento recebe `403`. As validações em tempo real dos formulários continuam funcionando, e o aviso de demonstração aparece no topo da aplicação.
- A porta `8099` é publicada **apenas em 127.0.0.1** (para testes no próprio servidor). Mude com `WEB_PORT` se estiver ocupada.
- Na primeira subida a API cria o esquema e carrega os dados fictícios (só quando o banco não tem usuários).

### Quem já tinha a versão Node.js/SQLite

Acrescente `POSTGRES_PASSWORD` ao `.env` antes de atualizar e rode `./deploy/update.sh`. O banco novo recebe os dados fictícios na primeira subida; o volume antigo `appsaude_appsaude-data` deixa de ser usado e pode ser removido depois, se não houver nada a guardar.

## 2. Expor pelo Cloudflare Tunnel

No painel **Zero Trust → Networks → Tunnels →** seu túnel **→ Public Hostname → Add**:

| Campo | Valor |
|---|---|
| Subdomain | `labs-appsaude` |
| Domain | `vortexsoftware.tech` |
| Service | **Opção A (direto):** `HTTP` · `appsaude-web:80` — exige que o `cloudflared` esteja na mesma rede Docker (`PROXY_NETWORK`). |
| | **Opção B (via Caddy):** `HTTP` · `caddy:80` (ou o nome/porta do seu Caddy) e acrescente o bloco de `deploy/Caddyfile.snippet`. |

O registro DNS (CNAME) é criado automaticamente. O nome `labs-appsaude.vortexsoftware.tech` fica no primeiro nível do domínio, então o certificado gratuito da Cloudflare já o cobre.

## 3. Proteger com Cloudflare Access (senha de demonstração + Access)

**Zero Trust → Access → Applications → Add an application → Self-hosted:**

1. **Application name:** Vortex Saúde (demo) · **Session duration:** 24 hours.
2. **Application domain:** `labs-appsaude.vortexsoftware.tech` (path vazio = o site inteiro).
3. **Policy 1 — Allow:** *Include → Emails* (os e-mails que podem ver a demonstração) ou *Emails ending in* `@suaempresa`. Método de login: **One-time PIN** (já vem ativo, sem provedor externo).
4. *(Opcional)* **Policy 2 — Bypass** para quem não deve passar pelo Access: crie uma segunda aplicação com os caminhos `labs-appsaude.vortexsoftware.tech/painel` e `/api/painel/publico` e política *Bypass → Everyone*, caso queira abrir o painel de TV sem login. O painel só mostra iniciais, sem dados pessoais.

Resultado: primeiro o Access pede o e-mail (PIN), depois a tela do sistema pede o usuário de demonstração (`admin`, `gestor`, `recepcao`, `regulador`, `farmaceutico`, `medico`, `enfermeiro` — senha `Demo@2026`). Com `READ_ONLY=true`, ninguém consegue alterar dados, nem com as credenciais públicas.

> **Importante:** o Access só protege o que passa pela Cloudflare. Mantenha o Nginx **sem** portas públicas (a publicação em `127.0.0.1` já faz isso) e o firewall do roteador sem redirecionamento para o servidor.

## 4. Monitoramento (Uptime Kuma)

Monitor **HTTP(s)** em `http://appsaude-web/healthz` (pela rede Docker) ou `http://appsaude-api:3333/api/health`; este último retorna `{"ok":true,"readOnly":true,...}`.

## 5. Operação

```bash
./deploy/update.sh        # atualiza o código e reconstrói, preservando o banco
./deploy/reset-demo.sh    # volta o banco de demonstração ao estado inicial
docker compose logs -f api
# backup do banco (opcional):
docker compose exec -T db pg_dump -U esaude esaude | gzip > appsaude.sql.gz
```

## 6. Testar o ambiente publicado

```bash
cd web && DEPLOY_URL=https://labs-appsaude.vortexsoftware.tech npm run test:deploy   # só sem o Access à frente
cd web && DEPLOY_URL=http://127.0.0.1:8099 npm run test:deploy                       # direto no servidor
```

(Com o Access ativo, o teste direto em `127.0.0.1:8099` é o caminho; o Access exige login interativo.)

## Segurança — resumo

- `JWT_SECRET` obrigatório em produção (a API não inicia sem ele); `CORS_ORIGIN` restringe a origem.
- Somente leitura imposto **no servidor** (não só na interface).
- Limites de memória nos contêineres (API 512 MB, Web 128 MB) e execução da API como usuário sem privilégios.
- Dados 100% fictícios; sem integração com sistemas oficiais.
