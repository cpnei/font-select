import { createHash } from 'node:crypto';

/** Where font stylesheets may come from. Every external stylesheet in `fonts.ts` must use one of these origins. */
export const styleOrigins = ['https://fonts.googleapis.com', 'https://cdn.jsdelivr.net'];
/** Where those stylesheets load font files from: Google Fonts serves them from gstatic, jsDelivr from itself. */
export const fontOrigins = ['https://fonts.gstatic.com', 'https://cdn.jsdelivr.net'];

/**
 * Production pages may only run this site's scripts and load styles and fonts from this site and the origins above.
 * Inline styles in `html` are allowed by hash. A <meta> policy cannot set frame-ancestors.
 */
export function contentSecurityPolicy(html: string) {
  const inlineStyles = Array.from(html.matchAll(/<style>([\s\S]*?)<\/style>/g),
    ([, css]) => `'sha256-${createHash('sha256').update(css).digest('base64')}'`);
  return [
    "default-src 'self'",
    "script-src 'self'",
    ['style-src', "'self'", ...styleOrigins, ...inlineStyles].join(' '),
    ['font-src', "'self'", ...fontOrigins].join(' '),
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
}
