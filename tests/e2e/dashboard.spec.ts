import { expect, test } from '@playwright/test';

test('painel carrega com navegação e aviso de limitação', async ({ page }) => {
  await page.goto('/dashboard.html');
  await expect(page.getByText('Outlook Email Extractor')).toBeVisible();
  await expect(page.getByRole('button', { name: 'E-mails' })).toBeVisible();
  await expect(page.getByText(/monitoramento depende das pastas abertas/i)).toBeVisible();
});

test('popup exibe estado do monitoramento', async ({ page }) => {
  await page.goto('/popup.html');
  await expect(page.getByText('Outlook Email Extractor')).toBeVisible();
  await expect(page.getByText('Monitoramento ativo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir wiki de uso' })).toBeVisible();
});

test('configuração de verificação em segundo plano está disponível', async ({ page }) => {
  await page.goto('/dashboard.html');
  await page.getByRole('button', { name: 'Configurações' }).click();
  await expect(page.getByText('Verificação em segundo plano')).toBeVisible();
  await expect(page.getByText(/mesmo com a aba minimizada/i)).toBeVisible();
});

test('wiki é publicada no build e navega entre páginas', async ({ page }) => {
  const markdown = await page.request.get('/wiki/index.md');
  expect(markdown.ok()).toBeTruthy();

  await page.goto('/wiki/index.html');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Wiki');
  const link = page.getByRole('link', { name: /Instalação/ }).first();
  await link.click();
  await expect(page).toHaveURL(/01-instalacao\.html/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Instalação');
});
