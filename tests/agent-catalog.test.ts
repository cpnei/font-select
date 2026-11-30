import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildCatalog, catalogPath, renderLlmsTxt } from '../src/agent-catalog';
import { fonts } from '../src/fonts';
import { pairingTextLimits, readPairingUrl } from '../src/pairing-share';

const site = { url: 'https://cpnei.github.io/font-select/', name: '字選 Font Select', description: '測試描述' };
const catalog = buildCatalog(site);
const publicFile = (url: string) => 'public/' + url.slice(site.url.length);

describe('agent catalog', () => {
  it('lists every font with a loadable source for every weight', () => {
    expect(catalog.fonts.map(font => font.id)).toEqual(fonts.map(font => font.id));
    expect(catalog.categories).not.toContain('全部字型');
    for (const font of catalog.fonts) {
      expect(catalog.categories).toContain(font.category);
      expect(font.weights).toContain(font.defaultWeight);
      expect(font.webFonts.map(face => face.fontWeight)).toEqual(font.weights);
      expect(existsSync(publicFile(font.licenseUrl)), font.licenseUrl).toBe(true);
      for (const face of font.webFonts) {
        const label = `${font.id} ${face.fontWeight}`;
        const local = fonts.find(({ id }) => id === font.id)!.loader.kind === 'local';
        if (face.hosting === 'self-host') {
          expect(local, label).toBe(true);
          expect(face, label).toEqual({ fontWeight: face.fontWeight, hosting: 'self-host' });
        } else {
          expect(local, label).toBe(false);
          expect(face.stylesheetUrl, label).toMatch(/^https:\/\/(fonts\.googleapis\.com|cdn\.jsdelivr\.net)\//);
        }
      }
    }
  });

  it('never hands out URLs to font files hosted on this site', () => {
    const output = JSON.stringify(catalog) + renderLlmsTxt(site);
    const siteUrls = output.split(site.url).slice(1).map(rest => rest.match(/^[^\s"`)]*/)![0]);
    expect(siteUrls.length).toBeGreaterThan(fonts.length);
    for (const path of siteUrls) expect(path).toMatch(/^(|catalog\.json|licenses\/[\w.-]+\.txt|#pairing\?\S*)$/);
    expect(catalog.fonts.some(font => font.webFonts.some(face => face.hosting === 'self-host'))).toBe(true);
  });

  it('builds pairing links the page can open', () => {
    const [heading, body] = [fonts.find(font => font.weights.length > 1)!, fonts.at(-1)!];
    const url = catalog.pairing.urlTemplate
      .replace('{headingFontId}', heading.id).replace('{headingWeight}', String(heading.weights.at(-1)))
      .replace('{bodyFontId}', body.id).replace('{bodyWeight}', String(body.defaultWeight));
    const pairing = readPairingUrl(new URL(url).hash)!;
    expect(url.startsWith(site.url + '#')).toBe(true);
    expect([pairing.heading.font.id, pairing.heading.weight]).toEqual([heading.id, heading.weights.at(-1)]);
    expect([pairing.body.font.id, pairing.body.weight]).toEqual([body.id, body.defaultWeight]);
    expect(catalog.pairing.optionalParams.headingText.maxLength).toBe(pairingTextLimits.heading);
  });

  it('points llms.txt at the catalog with a working example link', () => {
    const text = renderLlmsTxt(site);
    expect(text).toMatch(/^# 字選 Font Select\n\n> 測試描述\n/);
    expect(text).toContain(`(${site.url}${catalogPath})`);
    expect(text).toContain(`全部 ${fonts.length} 款`);
    const example = text.match(/例如 (\S+)/)![1];
    expect(readPairingUrl(new URL(example).hash)?.heading.font.id).toBe('noto-serif-tc');
  });
});
