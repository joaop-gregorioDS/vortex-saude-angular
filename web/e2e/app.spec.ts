import { test, expect, type Page } from '@playwright/test';

const login = async (page: Page, user: string) => {
  await page.goto('/login'); await page.getByLabel('Usuário').fill(user); await page.getByLabel('Senha').fill('Demo@2026'); await page.getByRole('button', { name: 'Entrar' }).click(); await expect(page).toHaveURL(/\/inicio/);
};

test('login: credenciais inválidas, perfis por módulo e saída', async ({ page }) => {
  await page.goto('/agenda'); await expect(page).toHaveURL(/\/login/);
  await page.getByLabel('Usuário').fill('admin'); await page.getByLabel('Senha').fill('errada'); await page.getByRole('button', { name: 'Entrar' }).click(); await expect(page.getByRole('alert')).toContainText('inválidos');
  await login(page, 'recepcao'); const nav = page.getByRole('navigation', { name: 'Módulos' }); await expect(nav).toContainText('Agendamento'); await expect(nav).not.toContainText('Medicamentos'); await expect(nav).not.toContainText('Dashboards');
  await page.goto('/farmacia'); await expect(page).toHaveURL(/\/inicio/, { message: 'o guard de módulo redireciona quem não tem acesso' });
  await page.getByRole('button', { name: 'Sair' }).click(); await expect(page).toHaveURL(/\/login/);
});

test('agendamento: grade, validação em tempo real, agendar, comprovante e cancelamento com motivo', async ({ page }) => {
  await login(page, 'recepcao'); await page.goto('/agenda'); await expect(page.getByRole('heading', { name: 'Agendamento' })).toBeVisible();
  const open = page.getByRole('link', { name: 'Abrir' }); await expect(open.first()).toBeVisible();
  // procura uma agenda com vagas livres
  const n = await open.count(); let found = false;
  for (let i = 0; i < n && !found; i++) { await open.nth(i).click(); await page.waitForSelector('.slots'); if (await page.locator('.slot.LIVRE').count() > 2) found = true; else await page.goto('/agenda'); }
  expect(found).toBe(true);
  const slot = page.locator('.slot.LIVRE').first(); const time = (await slot.locator('b').innerText()).trim(); await slot.click(); await expect(page.getByText(`${time} selecionado`)).toBeVisible();
  const picker = page.getByPlaceholder('Nome, CPF ou CNS…'); const agendar = page.getByRole('button', { name: 'Agendar', exact: true }); let name = '';
  for (let k = 0; k < 6; k++) {
    await picker.fill('Silva'); const hits = page.locator('.picker-list button'); await hits.first().waitFor(); const hit = hits.nth(k); name = (await hit.innerText()).split(String.fromCharCode(10))[0]; await hit.click(); await page.waitForTimeout(1200);
    if ((await page.locator('.alert-err').count()) === 0) break; await page.getByRole('button', { name: 'Trocar paciente' }).click();
  }
  const ack = page.getByLabel('Estou ciente dos alertas'); if (await ack.isVisible()) await ack.check(); await expect(agendar).toBeEnabled();
  await agendar.click(); await expect(page).toHaveURL(/\/agenda\/comprovante\//); const v = page.getByTestId('comprovante'); await expect(v).toContainText('Comprovante de agendamento'); await expect(v).toContainText(/Senha única [A-HJ-NP-Z2-9]{10}/); await expect(v.locator('svg rect').first()).toBeVisible();
  await page.goBack(); await expect(page.getByText(name.trim().slice(0, 8)).first()).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).first().click(); await page.getByLabel('Motivo do cancelamento').fill('Teste automatizado'); await page.getByRole('button', { name: 'Confirmar cancelamento' }).click(); await expect(page.getByText('Agendamento cancelado.')).toBeVisible();
});

test('medicamentos: alertas, dispensação com receita em controlados e relatórios da Portaria 344', async ({ page }) => {
  await login(page, 'farmaceutico'); await page.goto('/farmacia'); await expect(page.getByText('itens cadastrados')).toBeVisible();
  await page.getByLabel('Medicamento').first().selectOption({ label: 'Morfina 10 mg ⚠ A1' });
  await page.getByPlaceholder('Nome, CPF ou CNS…').fill('Silva'); await page.locator('.picker-list button').first().click(); await page.getByRole('button', { name: 'Dispensar' }).click(); await expect(page.getByText(/informe o número da receita/)).toBeVisible();
  await page.getByLabel('Receita (controlados)').fill('NR-E2E-1'); await page.getByRole('button', { name: 'Dispensar' }).click(); await expect(page.getByText(/dispensado/)).toBeVisible();
  await page.getByRole('button', { name: 'Portaria 344' }).click(); await expect(page.getByText('BMPO — Balanço')).toBeVisible(); await expect(page.locator('table.t').first()).toContainText('Morfina');
  await page.getByRole('button', { name: 'Abastecimento' }).click(); await expect(page.getByText('Cobertura').first()).toBeVisible(); await expect(page.getByText(/\d+ dias/).first()).toBeVisible();
});

test('dashboards: gráficos por perfil e filtro de período', async ({ page }) => {
  await login(page, 'gestor'); await page.goto('/dashboards'); await expect(page.getByTestId('charts').locator('app-chart svg, app-chart .hbars, app-chart .kpi').first()).toBeVisible();
  const before = await page.getByTestId('charts').locator('app-chart').count(); expect(before).toBeGreaterThan(2);
  await page.getByLabel('De', { exact: true }).fill('2000-01-01'); await page.getByLabel('Até', { exact: true }).fill('2000-01-02'); await page.getByRole('button', { name: 'Aplicar' }).click(); await expect(page.getByTestId('charts')).toBeVisible();
});
