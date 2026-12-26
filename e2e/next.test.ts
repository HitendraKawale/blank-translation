import { countUp, expect, test, whileEdited } from './shared.ts';

test('translates server and client components before any script runs', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) });
  await page.goto('/pl');
  await expect(page).toHaveTitle('Skrzynka zespołu');
  await expect(page.locator('h1')).toHaveText('Dzień dobry, Ada');
  await expect(page.locator('#server a').first()).toHaveAttribute('href', '#guide');
  await expect(page.locator('#client')).toHaveText('Masz 1 nieprzeczytaną wiadomość.');
  await expect(page.getByRole('searchbox')).toHaveAttribute('placeholder', 'Szukaj wiadomości');
  await page.close();
});

test('works after hydration and after changing the language', async ({ page }) => {
  await page.goto('/en');
  await countUp(page, ['You have 1 unread message.', 'You have 2 unread messages.']);
  await page.getByRole('link', { name: '日本語' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('h1')).toHaveText('おはよう、Ada');
  await countUp(page, ['未読メッセージ1件があります。', '未読メッセージ2件があります。']);
  await page.goto('/ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('shows edited source text at once', async ({ page }, { project }) => {
  test.skip(project.name !== 'next-dev', 'development only');
  await page.goto('/pl');
  await expect(page.locator('h1')).toHaveText('Dzień dobry, Ada');
  await whileEdited(
    '../examples/next/app/[locale]/page.tsx',
    'Good morning',
    'Good evening',
    async () => {
      // There is no Polish for the new text yet, so the source text shows.
      await expect(page.locator('h1')).toHaveText('Good evening, Ada', { timeout: 15_000 });
    },
  );
  await expect(page.locator('h1')).toHaveText('Dzień dobry, Ada', { timeout: 15_000 });
});
