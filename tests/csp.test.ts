import { expect, it } from 'vitest';
import { contentSecurityPolicy, fontOrigins, styleOrigins } from '../src/csp';
import { webFontSpec } from '../src/font-spec';
import { fonts } from '../src/fonts';

it('allows every external font stylesheet in the catalog', () => {
  // Offline check only: the font files these stylesheets point at are covered by `npm run test:fonts`.
  for (const font of fonts) {
    for (const weight of font.weights) {
      const spec = webFontSpec(font, weight);
      if (spec.hosting === 'self-host') continue;
      expect(styleOrigins, `${font.id} ${weight}: add this origin to src/csp.ts`).toContain(new URL(spec.stylesheetUrl).origin);
    }
  }
});

it('lists the allowed origins and hashes inline styles', () => {
  const policy = contentSecurityPolicy('<style>a{}</style>');
  for (const origin of [...styleOrigins, ...fontOrigins]) expect(policy).toContain(origin);
  expect(policy).toContain("script-src 'self';");
  expect(policy).toMatch(/style-src [^;]*'sha256-[A-Za-z0-9+/]+=*'/);
});
