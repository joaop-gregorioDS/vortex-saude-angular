import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** Entra pela tela, nas duas etapas (senha e código simulado). */
export const login = async (page: Page, user: string) => {
  await page.goto('/login'); await page.getByLabel('Usuário').fill(user); await page.getByLabel('Senha').fill('Demo@2026'); await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Preencher' }).click(); await page.getByRole('button', { name: 'Entrar' }).click(); await expect(page).toHaveURL(/\/inicio/);
};

/** Token de sessão direto pela API, para preparar dados nos testes. */
export const apiToken = async (request: APIRequestContext, user: string, base = 'http://localhost:3333') => {
  const step = await (await request.post(`${base}/api/auth/login`, { data: { username: user, password: 'Demo@2026' } })).json() as { mfaToken: string; demoCode: string };
  return ((await (await request.post(`${base}/api/auth/mfa`, { data: { mfaToken: step.mfaToken, code: step.demoCode } })).json()) as { token: string }).token;
};
