import { createHash } from 'node:crypto';
import { defineConfig, type HtmlTagDescriptor } from 'vite';
import { fonts } from './src/fonts.ts';
import { renderHome } from './src/view.ts';
import { buildCatalog, catalogPath, llmsPath, renderLlmsTxt } from './src/agent-catalog.ts';

const base = '/font-select/';
const siteUrl = new URL(base, 'https://cpnei.github.io').href;
const siteName = '字選 Font Select';
const title = '免費繁體中文字型預覽與比較｜字選 Font Select';
const description = `用自己的文字預覽與比較 ${fonts.length} 款可商用的繁體中文開源字型，試搭標題和內文，並查看字型下載與授權資訊。`;
const agentFiles = (url: string): Record<string, { type: string; source: string }> => {
  const site = { url, name: siteName, description };
  return {
    [catalogPath]: { type: 'application/json; charset=utf-8', source: JSON.stringify(buildCatalog(site), null, 2) + '\n' },
    [llmsPath]: { type: 'text/plain; charset=utf-8', source: renderLlmsTxt(site) },
  };
};

/**
 * Production pages may only run this site's scripts and load styles and fonts from this site, Google Fonts and the
 * pinned jsDelivr packages. Inline styles are allowed by hash. A <meta> policy cannot set frame-ancestors.
 */
function contentSecurityPolicy(html: string): HtmlTagDescriptor {
  const inlineStyles = Array.from(html.matchAll(/<style>([\s\S]*?)<\/style>/g),
    ([, css]) => `'sha256-${createHash('sha256').update(css).digest('base64')}'`);
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    ['style-src', "'self'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net', ...inlineStyles].join(' '),
    "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
  return { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' };
}

export default defineConfig({
  base,
  define: {
    'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl),
    'import.meta.env.VITE_SITE_TITLE': JSON.stringify(title),
    'import.meta.env.VITE_SITE_DESCRIPTION': JSON.stringify(description),
  },
  plugins: [
    {
      name: 'font-select-html',
      transformIndexHtml: {
        order: 'post',
        handler(html, { server }) {
          return {
            html: html.replace('<div id="app"></div>', () => `<div id="app">${renderHome(base)}</div>`),
            tags: [
              // The dev server injects inline styles for hot reload, so only built pages get the policy.
              ...(server ? [] : [contentSecurityPolicy(html)]),
              {
                tag: 'script',
                attrs: { type: 'application/ld+json' },
                children: JSON.stringify({
                  '@context': 'https://schema.org',
                  '@type': 'WebApplication',
                  name: siteName,
                  url: siteUrl,
                  description,
                  inLanguage: 'zh-Hant-TW',
                  applicationCategory: 'DesignApplication',
                  isAccessibleForFree: true,
                }).replace(/</g, '\\u003c'),
                injectTo: 'head',
              },
              {
                tag: 'link',
                attrs: { rel: 'alternate', type: 'application/json', href: base + catalogPath, title: '字型目錄 JSON' },
                injectTo: 'head',
              },
            ],
          };
        },
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const path = req.url?.split('?')[0] ?? '';
          const file = path.startsWith(base) ? agentFiles(`http://${req.headers.host}${base}`)[path.slice(base.length)] : undefined;
          if (!file) return next();
          res.setHeader('Content-Type', file.type);
          res.end(file.source);
        });
      },
      generateBundle() {
        for (const [fileName, { source }] of Object.entries(agentFiles(siteUrl))) {
          this.emitFile({ type: 'asset', fileName, source });
        }
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${siteUrl}</loc></url>
</urlset>
`,
        });
      },
    },
  ],
});
