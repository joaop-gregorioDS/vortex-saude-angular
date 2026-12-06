import { test, expect } from '@playwright/test';

test('demonstração somente leitura: login, consulta, validação em tempo real e recusa de gravações', async ({ page }) => {
  await page.goto('/login'); await page.getByLabel('Usuário').fill('recepcao'); await page.getByLabel('Senha').fill('Demo@2026'); await page.getByRole('button', { name: 'Entrar' }).click(); await expect(page).toHaveURL(/\/inicio/);
  await expect(page.getByTestId('aviso-leitura')).toContainText('somente leitura');
  await page.goto('/agenda'); await page.waitForSelector('table.t tbody a'); const n = await page.getByRole('link', { name: 'Abrir' }).count(); let ok = false;
  for (let k = 0; k < n && !ok; k++) { await page.getByRole('link', { name: 'Abrir' }).nth(k).click(); await page.waitForSelector('.slots'); if ((await page.locator('.slot.LIVRE').count()) > 2) ok = true; else { await page.goto('/agenda'); await page.waitForSelector('table.t tbody a'); } }
  expect(ok).toBe(true);
  await page.locator('.slot.LIVRE').first().click(); await page.getByPlaceholder('Nome, CPF ou CNS…').fill('Silva'); await page.locator('.picker-list button').first().click(); await page.waitForTimeout(1200);
  await expect(page.locator('.toast-err')).toHaveCount(0); // a validação em tempo real (POST) continua liberada
  const ack = page.getByLabel('Estou ciente dos alertas'); if (await ack.isVisible()) await ack.check();
  const agendar = page.getByRole('button', { name: 'Agendar', exact: true }); if (await agendar.isEnabled()) { await agendar.click(); await expect(page.locator('.toast-err')).toContainText('somente leitura'); await expect(page).toHaveURL(/\/agenda\/(?!comprovante)/); }
  await page.goto('/pacientes'); await expect(page.locator('table.t tbody tr').first()).toBeVisible();
  await page.goto('/painel'); await expect(page.locator('.tv')).toBeVisible();
});

test('demonstração: gestor vê os dashboards com dados e o painel de TV é público', async ({ page, browser }) => {
  await page.goto('/login'); await page.getByLabel('Usuário').fill('gestor'); await page.getByLabel('Senha').fill('Demo@2026'); await page.getByRole('button', { name: 'Entrar' }).click(); await expect(page).toHaveURL(/\/inicio/);
  await page.goto('/dashboards'); await expect(page.getByTestId('charts').locator('app-chart').first()).toBeVisible(); expect(await page.getByTestId('charts').locator('app-chart').count()).toBeGreaterThan(2);
  const anon = await (await browser.newContext()).newPage(); await anon.goto('/painel'); await expect(anon.getByRole('heading', { level: 1 })).toBeVisible(); await anon.context().close();
});
