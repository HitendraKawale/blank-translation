import { readFile, writeFile } from 'node:fs/promises';
import { test as base, expect, type Page } from '@playwright/test';

export { expect };

/** Fails a test on any error in the browser. Hydration mismatches are reported there. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** Counts up in a language where the link stands first or the word changes, and checks that React keeps the link. */
export async function countUp(page: Page, texts: readonly string[]): Promise<void> {
  const text = page.locator('#client');
  const link = text.locator('a');
  await expect(text).toHaveText(texts[0] ?? '');
  await link.evaluate((element) => element.setAttribute('data-same', 'yes'));
  for (const expected of texts.slice(1)) {
    await page.locator('section button').first().click();
    await expect(text).toHaveText(expected);
  }
  await expect(link).toHaveAttribute('data-same', 'yes');
  await link.click();
  await expect(page).toHaveURL(/#unread$/);
}

/** Changes a source file while the test runs, and always puts it back. */
export async function whileEdited(
  path: string,
  from: string,
  to: string,
  run: () => Promise<void>,
) {
  const original = await readFile(path, 'utf8');
  if (!original.includes(from)) throw new Error(`${path} does not contain "${from}"`);
  await writeFile(path, original.replace(from, to));
  try {
    await run();
  } finally {
    await writeFile(path, original);
  }
}
