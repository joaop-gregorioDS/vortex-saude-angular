import { test, expect, type Page } from '@playwright/test';

const login = async (page: Page, user: string) => { await page.goto('/login'); await page.getByLabel('Usuário').fill(user); await page.getByLabel('Senha').fill('Demo@2026'); await page.getByRole('button', { name: 'Entrar' }).click(); await expect(page).toHaveURL(/\/inicio/); };
const cpf = () => { const b = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)); const dv = (n: number[]) => { let s = 0; n.forEach((x, i) => (s += x * (n.length + 1 - i))); const r = (s * 10) % 11; return r === 10 ? 0 : r; }; const d1 = dv(b); return [...b, d1, dv([...b, d1])].join(''); };
const letters = () => Array.from({ length: 6 }, () => 'bcdfghjklmnpqrstvz'[Math.floor(Math.random() * 18)]).join('');
const uniqueName = `Zeferina ${letters()} Quintana`;
const mother = `Mae ${letters()} Quintana`;
const fill = async (page: Page, o: { name: string; cpf: string }) => { await page.getByLabel('Nome completo *').fill(o.name); await page.getByLabel('Nascimento *').fill('1975-03-09'); await page.getByLabel('Nome da mãe *').fill(mother); await page.getByLabel('CPF').fill(o.cpf); };

test.describe.serial('pacientes e regulação', () => {
  test('pacientes: validação no cliente, cadastro, duplicidade por documento e por nome fonético', async ({ page }) => {
    await login(page, 'recepcao'); await page.goto('/pacientes/novo');
    await page.getByLabel('CPF').fill('111.111.111-11'); await page.getByLabel('CPF').blur(); await expect(page.getByText('CPF inválido.')).toBeVisible();
    await page.getByLabel('Nome completo *').fill('Maria'); await page.getByLabel('Nome completo *').blur(); await expect(page.getByText('Informe nome e sobrenome.')).toBeVisible();
    const doc = cpf(); await fill(page, { name: uniqueName, cpf: doc }); await page.getByRole('button', { name: 'Cadastrar paciente' }).click(); await expect(page).toHaveURL(/\/pacientes\/[a-z0-9]+$/); await expect(page.getByRole('heading', { name: uniqueName })).toBeVisible();
    await page.goto('/pacientes/novo'); await fill(page, { name: 'Outra Pessoa Silva', cpf: doc }); await expect(page.getByRole('alert').filter({ hasText: 'CPF já cadastrado' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Cadastrar paciente' })).toBeDisabled();
    await page.goto('/pacientes/novo'); await fill(page, { name: uniqueName.toUpperCase(), cpf: cpf() }); await expect(page.getByTestId('alerta-duplicidade')).toBeVisible(); const save = page.getByRole('button', { name: 'Cadastrar paciente' }); await expect(save).toBeDisabled(); await page.getByLabel('Confirmo que se trata de outra pessoa').check(); await expect(save).toBeEnabled(); await save.click(); await expect(page).toHaveURL(/\/pacientes\/[a-z0-9]+$/);
    await page.goto('/pacientes'); await page.getByLabel('Buscar paciente').fill(uniqueName.split(' ')[1]); await expect(page.locator('table.t tbody tr').first()).toContainText(/zeferina/i); await expect(page.locator('table.t tbody tr')).toHaveCount(2);
  });

  test('regulação: inscrição, duplicidade, etapas, critério do regulador e cancelamento com motivo', async ({ page }) => {
    await login(page, 'recepcao'); await page.goto('/regulacao/nova'); await page.getByPlaceholder('Nome, CPF ou CNS…').fill(uniqueName.split(' ')[1]); await page.locator('.picker-list button').first().click();
    await page.locator('select[formcontrolname=specialtyId]').selectOption({ label: 'Pediatria' }); await page.getByLabel('Justificativa clínica').fill('Avaliação pediátrica'); await page.getByRole('button', { name: 'Incluir na lista de espera' }).click(); await expect(page).toHaveURL(/\/regulacao\/[a-z0-9]+$/); await expect(page.getByRole('heading', { name: 'Zeferina' })).toBeVisible(); await expect(page.locator('.timeline li')).toHaveCount(1);
    await page.goto('/regulacao/nova'); await page.getByPlaceholder('Nome, CPF ou CNS…').fill(uniqueName.split(' ')[1]); await page.locator('.picker-list button').first().click(); await page.locator('select[formcontrolname=specialtyId]').selectOption({ label: 'Pediatria' }); await page.getByRole('button', { name: 'Incluir na lista de espera' }).click(); await expect(page.getByRole('alert')).toContainText('duplicidade');
    await page.getByRole('button', { name: 'Sair' }).click();
    await login(page, 'regulador'); await page.goto('/regulacao'); await expect(page.getByTestId('aviso-regulador')).toBeVisible(); await page.getByLabel('Paciente', { exact: true }).fill('Zeferina'); await page.getByRole('button', { name: 'Filtrar' }).click(); await page.getByRole('link', { name: 'Abrir' }).first().click();
    await page.locator('select[formcontrolname=situation]').selectOption('Em análise'); await page.locator('select[formcontrolname=priority]').selectOption({ label: '1 · Urgência' }); await page.getByRole('button', { name: 'Registrar etapa' }).click(); await expect(page.getByText('Etapa registrada.')).toBeVisible(); await expect(page.locator('.timeline li')).toHaveCount(2); await expect(page.getByText('Prioridade 1')).toBeVisible();
    await page.locator('select[formcontrolname=criterion]').selectOption('CRIANCA'); await page.getByRole('button', { name: 'Salvar', exact: true }).click(); await expect(page.getByText('Critério salvo.')).toBeVisible(); await expect(page.locator('.badge-info', { hasText: 'CRIANCA' })).toBeVisible();
    await page.locator('select[formcontrolname=situation]').selectOption('Cancelada'); await page.getByRole('button', { name: 'Registrar etapa' }).click(); await expect(page.getByText(/motivo e a observação/)).toBeVisible();
    await page.getByLabel('Motivo / justificativa').fill('Teste automatizado'); await page.getByLabel('Observação').fill('Encerrada pelo teste'); await page.getByRole('button', { name: 'Registrar etapa' }).click(); await expect(page.getByText('Solicitação encerrada')).toBeVisible();
  });

  test('pacientes: gestão inativa o cadastro de teste', async ({ page }) => {
    await login(page, 'admin'); await page.goto('/pacientes'); await page.getByLabel('Buscar paciente').fill(uniqueName.split(' ')[1]);
    for (let i = 0; i < 2; i++) { await expect(page.locator('table.t tbody tr').first()).toContainText(/zeferina/i); await page.getByRole('link', { name: 'Abrir' }).first().click(); await page.getByRole('button', { name: 'Inativar' }).click(); await page.getByLabel('Motivo da inativação').fill('Cadastro de teste'); await page.getByRole('button', { name: 'Confirmar' }).click(); await expect(page).toHaveURL(/\/pacientes$/); await page.getByLabel('Buscar paciente').fill(uniqueName.split(' ')[1]); }
    await expect(page.locator('table.t tbody tr')).toHaveCount(1); await expect(page.locator('table.t tbody tr')).toContainText('Nenhum paciente encontrado');
  });
});
