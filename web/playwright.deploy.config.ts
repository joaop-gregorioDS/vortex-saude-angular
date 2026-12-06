import { defineConfig } from '@playwright/test';

/** Testes contra um ambiente já publicado (ex.: contêineres do docker compose): DEPLOY_URL=http://127.0.0.1:8099 */
export default defineConfig({
  testDir: './e2e-deploy',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: process.env['DEPLOY_URL'] ?? 'http://127.0.0.1:8099', channel: 'chrome', headless: true, locale: 'pt-BR', viewport: { width: 1366, height: 800 } },
});
