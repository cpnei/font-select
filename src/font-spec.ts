import type { FontDefinition } from './fonts.ts';

/**
 * How another site can load one weight of a catalog font. Google Fonts and jsDelivr are public CDNs meant for linking.
 * This site's own WOFF2 files sit on GitHub Pages bandwidth, so machine-readable output never lists their URLs:
 * those fonts are marked `self-host`, and the reader gets the official file from `downloadUrl` instead.
 */
export function webFontSpec(font: FontDefinition, weight: number) {
  const source = font.loader;
  if (source.kind === 'local') return { hosting: 'self-host' as const };
  if (source.kind === 'stylesheet') {
    return {
      family: source.family, hosting: 'public-cdn' as const,
      stylesheetUrl: typeof source.stylesheet === 'string' ? source.stylesheet : source.stylesheet[weight],
    };
  }
  return { family: source.family, hosting: 'public-cdn' as const, stylesheetUrl: 'https://fonts.googleapis.com/css2?' + new URLSearchParams({
    family: source.family + source.axis, display: 'swap',
  }) };
}

/** The family name the author publishes, for installing the downloaded font. */
export const publishedFamily = (font: FontDefinition) =>
  font.loader.kind === 'local' ? font.loader.originalFamily : font.loader.family;

export const fontStretch = (font: FontDefinition) =>
  font.loader.kind === 'stylesheet' ? font.loader.stretch : undefined;

export const licenseUrl = (font: FontDefinition, siteUrl: string) => new URL(font.licensePath, siteUrl).href;
