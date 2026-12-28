import { countUp, expect, test, whileEdited } from './shared.ts';

test('starts in the source language and changes without a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Good morning, Ada');
  await page.getByRole('button', { name: 'Polski' }).click();
  await expect(page.locator('h1')).toHaveText('Dzień dobry, Ada');
  await countUp(page, [
    'Masz 1 nieprzeczytaną wiadomość.',
    'Masz 2 nieprzeczytane wiadomości.',
    'Masz 3 nieprzeczytane wiadomości.',
    'Masz 4 nieprzeczytane wiadomości.',
    'Masz 5 nieprzeczytanych wiadomości.',
  ]);
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('sends no source text of the locale files to the browser', async ({ page }, { project }) => {
  test.skip(project.name !== 'vite', 'production only');
  await page.goto('/');
  const file = page.waitForResponse((response) => /\/pl-.*\.js$/.test(response.url()));
  await page.getByRole('button', { name: 'Polski' }).click();
  const code = await (await file).text();
  expect(code).toContain('Szukaj');
  expect(code).not.toContain('Search messages');
});

test('shows edited source text at once', async ({ page }, { project }) => {
  test.skip(project.name !== 'vite-dev', 'development only');
  await page.goto('/');
  await whileEdited(
    page.getByRole('button', { name: 'Switch role' }),
    '../examples/vite/src/inbox.tsx',
    'Switch role',
    'Change role',
    async () => {
      await expect(page.getByRole('button', { name: 'Change role' })).toBeVisible();
    },
  );
  await expect(page.getByRole('button', { name: 'Switch role' })).toBeVisible();
});
