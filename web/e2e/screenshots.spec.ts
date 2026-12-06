import { test, expect, type Page } from '@playwright/test';

/** Gera as imagens do README (rode com SHOTS=1). */
test.skip(!process.env['SHOTS'], 'somente com SHOTS=1');
const login = async (page: Page, user: string) => { await page.goto('/login'); await page.getByLabel('Usuário').fill(user); await page.getByLabel('Senha').fill('Demo@2026'); await page.getByRole('button', { name: 'Entrar' }).click(); await expect(page).toHaveURL(/\/inicio/); };

test('capturas', async ({ page }) => {
  await page.goto('/login'); await page.screenshot({ path: '../docs/01-login.png' });
  await login(page, 'admin'); await page.goto('/agenda'); await page.waitForSelector('table.t tbody tr'); await page.screenshot({ path: '../docs/02-agendas.png' });
  const tok = (await (await page.request.post('http://localhost:3333/api/auth/login', { data: { username: 'admin', password: 'Demo@2026' } })).json()).token as string; const list = await (await page.request.get('http://localhost:3333/api/agenda/agendas', { headers: { authorization: `Bearer ${tok}` } })).json() as { id: string; free: number; used: number; holiday: string | null }[];
  const pick = list.find((a) => a.free > 3 && a.used > 2 && !a.holiday)!; await page.goto(`/agenda/${pick.id}`); await page.waitForSelector('.slot.LIVRE');
  await page.locator('.slot.LIVRE').first().click(); await page.screenshot({ path: '../docs/03-grade-horarios.png', fullPage: true });
  await page.goto('/farmacia'); await page.waitForSelector('.stat'); await page.screenshot({ path: '../docs/04-medicamentos.png', fullPage: true });
  await page.getByRole('button', { name: 'Portaria 344' }).click(); await page.waitForSelector('table.t tbody tr'); await page.screenshot({ path: '../docs/05-portaria-344.png', fullPage: true });
  await page.goto('/pacientes'); await page.waitForSelector('table.t tbody a'); await page.screenshot({ path: '../docs/07-pacientes.png' });
  await page.goto('/regulacao'); await page.waitForSelector('table.t tbody a'); await page.screenshot({ path: '../docs/08-regulacao.png' });
  await page.goto('/pronto'); await page.waitForSelector('button.enc'); await page.locator('button.enc').nth(1).click(); await page.screenshot({ path: '../docs/09-pronto-atendimento.png', fullPage: true });
  const qs = await (await page.request.get('http://localhost:3333/api/pronto/fila', { headers: { authorization: `Bearer ${tok}` } })).json() as { rows: { id: string; status: string }[] }; const cl = qs.rows.find((r) => r.status === 'TRIAGEM'); if (cl) await page.request.post(`http://localhost:3333/api/pronto/${cl.id}/chamar`, { headers: { authorization: `Bearer ${tok}` }, data: { sector: 'Consultório 1', room: '1A' } });
  await page.goto('/painel'); await page.waitForSelector('.who'); await page.waitForTimeout(500); await page.screenshot({ path: '../docs/10-painel-tv.png' });
  await page.goto('/dashboards'); await page.waitForSelector('app-chart svg'); await page.waitForTimeout(500); await page.screenshot({ path: '../docs/06-dashboards.png', fullPage: true });
});
