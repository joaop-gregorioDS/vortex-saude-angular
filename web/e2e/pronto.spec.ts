import { test, expect, type Page } from '@playwright/test';

const login = async (page: Page, user: string) => { await page.goto('/login'); await page.getByLabel('Usuário').fill(user); await page.getByLabel('Senha').fill('Demo@2026'); await page.getByRole('button', { name: 'Entrar' }).click(); await expect(page).toHaveURL(/\/inicio/); };
const cpf = () => { const b = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)); const dv = (n: number[]) => { let s = 0; n.forEach((x, i) => (s += x * (n.length + 1 - i))); const r = (s * 10) % 11; return r === 10 ? 0 : r; }; const d1 = dv(b); return [...b, d1, dv([...b, d1])].join(''); };
const word = () => 'Q' + Array.from({ length: 5 }, () => 'bcdfghjklmnprstvz'[Math.floor(Math.random() * 17)]).join('');

test('pronto atendimento: recepção, classificação, chamada no painel de TV (só iniciais) e atendimento', async ({ page, browser }) => {
  const first = word(), last = word(); const full = `${first} Zanzibar ${last}`; const initials = `${first[0]}. Z. ${last[0]}.`;
  const tok = (await (await page.request.post('http://localhost:3333/api/auth/login', { data: { username: 'admin', password: 'Demo@2026' } })).json()).token as string; const auth = { authorization: `Bearer ${tok}` };
  const created = await page.request.post('http://localhost:3333/api/pacientes', { headers: auth, data: { name: full, birthDate: '1988-06-15', sex: 'F', motherName: 'Mae Zanzibar', cpf: cpf() } }); expect(created.status()).toBe(201); const pid = (await created.json()).id as string;
  try {
    await login(page, 'recepcao'); await page.goto('/pronto'); await expect(page.getByText('aguardando', { exact: true })).toBeVisible();
    await page.getByPlaceholder('Nome, CPF ou CNS…').fill(first); await page.locator('.picker-list button').first().click(); await page.getByLabel('Queixa principal').fill('Dor torácica'); await page.getByRole('button', { name: 'Incluir na fila' }).click(); await expect(page.getByText('Paciente incluído na fila.')).toBeVisible();
    const card = page.locator('button.enc', { hasText: full }); await expect(card).toContainText('Aguardando classificação'); await card.click(); await expect(page.getByText('Classificação, chamada e atendimento são feitos pelos perfis clínicos.')).toBeVisible();
    await page.getByRole('button', { name: 'Sair' }).click();

    await login(page, 'enfermeiro'); await page.goto('/pronto'); await page.locator('button.enc', { hasText: full }).click();
    await page.locator('select[formcontrolname=risk]').selectOption({ label: 'Laranja · Muito urgente' }); await page.locator('input[formcontrolname=temp]').fill('99'); await page.getByRole('button', { name: 'Classificar' }).click(); await expect(page.getByText('Temperatura inválida.')).toBeVisible();
    await page.locator('input[formcontrolname=temp]').fill('37.4'); await page.locator('input[formcontrolname=pa]').fill('150x95'); await page.getByRole('button', { name: 'Classificar' }).click(); await expect(page.getByText(/Classificado: Laranja/)).toBeVisible(); await expect(page.locator('button.enc').first()).toBeVisible();
    await page.locator('select[formcontrolname=sector]').selectOption('Consultório 2'); await page.getByLabel('Sala (opcional)').fill('2B');
    const tv = await (await browser.newContext({ locale: 'pt-BR' })).newPage(); await tv.goto('/painel'); await expect(tv.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('button', { name: /Chamar/ }).click(); await expect(page.getByText('Chamada enviada ao painel.')).toBeVisible();
    await expect(tv.locator('.who')).toHaveText(initials, { timeout: 10_000 }); await expect(tv.getByTestId('frase')).toContainText('Consultório 2, sala 2B'); await expect(tv.locator('body')).not.toContainText('Zanzibar');
    await page.getByRole('button', { name: 'Iniciar atendimento' }).click(); await expect(page.getByText('Atendimento iniciado.')).toBeVisible();
    await page.getByLabel('Avaliação').fill('Dor torácica atípica'); await page.getByLabel('Conduta').fill('ECG e observação'); await page.getByLabel('CID-10 (opcional)').fill('XX'); await page.getByRole('button', { name: 'Finalizar' }).click(); await expect(page.getByText('CID inválido.')).toBeVisible();
    await page.getByLabel('CID-10 (opcional)').fill('R07'); await page.getByRole('button', { name: 'Finalizar' }).click(); await expect(page.getByText('Atendimento finalizado.')).toBeVisible(); await expect(page.locator('button.enc', { hasText: full })).toHaveCount(0);
    await tv.context().close();
  } finally { await page.request.post(`http://localhost:3333/api/pacientes/${pid}/inativar`, { headers: auth, data: { reason: 'Cadastro de teste' } }); }
});
