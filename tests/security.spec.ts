import { expect, test, type Page } from '@playwright/test';

async function recordViolations(page: Page) {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { cspViolations: string[] }).cspViolations = seen;
    document.addEventListener('securitypolicyviolation', event => seen.push(`${event.effectiveDirective} ${event.blockedURI}`));
  });
  return () => page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations);
}

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
});

test('runs the page, a shared pairing, and the share dialog without policy violations', async ({ page }) => {
  const violations = await recordViolations(page);
  await page.goto('./#pairing?v=1&heading=line-seed-tw&headingWeight=700&body=noto-sans-tc&bodyWeight=400&headingText=%E6%A8%99%E9%A1%8C');
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /script-src 'self'/);
  await expect(page.locator('#pairing-shared-note')).toBeVisible();
  await expect(page.locator('#hero-title')).toBeVisible();
  await page.getByRole('button', { name: '分享搭配' }).click();
  await expect(page.getByRole('dialog', { name: '分享搭配' })).toBeVisible();
  await page.locator('#font-grid .font-card').first().scrollIntoViewIfNeeded();
  expect(await violations()).toEqual([]);
});

test('blocks injected inline scripts', async ({ page }) => {
  const violations = await recordViolations(page);
  await page.goto('./');
  const ran = await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'window.injected = true';
    document.body.append(script);
    return (window as unknown as { injected?: boolean }).injected ?? false;
  });
  expect(ran).toBe(false);
  await expect.poll(violations).toContainEqual(expect.stringMatching(/^script-src-elem inline/));
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('still applies the hashed noscript styles', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#font-grid .font-card').first()).toBeVisible();
    await expect(page.locator('.editor')).toBeHidden();
  });
});
