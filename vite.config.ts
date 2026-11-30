import { defineConfig } from 'vite';
import { fonts } from './src/fonts.ts';
import { renderHome } from './src/view.ts';
import { buildCatalog, catalogPath, llmsPath, renderLlmsTxt } from './src/agent-catalog.ts';
import { contentSecurityPolicy } from './src/csp.ts';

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
              ...(server ? [] : [{
                tag: 'meta',
                attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy(html) },
                injectTo: 'head-prepend' as const,
              }]),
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
