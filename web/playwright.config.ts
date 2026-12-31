import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4200', channel: 'chrome', headless: true, locale: 'pt-BR', viewport: { width: 1366, height: 800 } },
  webServer: [
    { command: 'dotnet run --project ../api-dotnet/VortexSaude.Api --no-launch-profile', env: { ASPNETCORE_ENVIRONMENT: 'Development', ASPNETCORE_URLS: 'http://localhost:3333' }, url: 'http://localhost:3333/api/health', reuseExistingServer: true, timeout: 120_000 },
    { command: 'npx ng serve --port 4200', url: 'http://localhost:4200', reuseExistingServer: true, timeout: 180_000 },
  ],
});
