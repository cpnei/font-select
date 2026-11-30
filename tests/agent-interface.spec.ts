import { expect, test } from '@playwright/test';

test('publishes the catalog and llms.txt, and opens a pairing built from them', async ({ page, request }) => {
  const catalogResponse = await request.get('catalog.json');
  expect(catalogResponse.ok()).toBe(true);
  expect(catalogResponse.headers()['content-type']).toContain('application/json');
  const catalog = await catalogResponse.json();

  const llms = await request.get('llms.txt');
  expect(llms.ok()).toBe(true);
  expect(llms.headers()['content-type']).toContain('text/plain');
  expect(await llms.text()).toContain(catalog.url + 'catalog.json');

  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.goto('./');
  await expect(page.locator('link[rel="alternate"][type="application/json"]')).toHaveAttribute('href', '/font-select/catalog.json');
  const cardIds = await page.locator('#font-grid .font-card').evaluateAll(cards => cards.map(card => card.getAttribute('data-font')));
  expect(cardIds.sort()).toEqual(catalog.fonts.map((font: { id: string }) => font.id).sort());

  const heading = catalog.fonts.find((font: { weights: number[] }) => font.weights.length > 1);
  const body = catalog.fonts.at(-1);
  const hash = new URL(catalog.pairing.urlTemplate
    .replace('{headingFontId}', heading.id).replace('{headingWeight}', String(heading.weights.at(-1)))
    .replace('{bodyFontId}', body.id).replace('{bodyWeight}', String(body.defaultWeight))).hash;
  await page.goto('./' + hash);
  await expect(page.locator('#pairing-heading-font')).toHaveValue(heading.id);
  await expect(page.locator('#pairing-heading-weight')).toHaveValue(String(heading.weights.at(-1)));
  await expect(page.locator('#pairing-body-font')).toHaveValue(body.id);
  await expect(page.locator('#pairing-preview-heading')).toHaveCSS('font-weight', String(heading.weights.at(-1)));
});
