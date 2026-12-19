// @ts-check
import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import path from 'node:path';
import sitemap from '@astrojs/sitemap';
import starlight from '@astrojs/starlight';
import { parse as parseYaml } from 'yaml';
import starlightLinksValidator from 'starlight-links-validator';
import sbwMarkdown from './src/lib/sbw-markdown.mjs';
import { pluginOutputBlocks } from './src/lib/ec-output.mjs';
import { sbwDark, sbwLight } from './src/lib/ec-themes.mjs';

// Sitemap <lastmod> for notes, from front matter (`updated`, else `date`), never build time.
const DOCS = './src/content/docs';
const lastmod = new Map();
for (const bench of ['legion', 'lab']) {
  for (const f of fs.readdirSync(path.join(DOCS, bench)).filter((n) => n.endsWith('.md'))) {
    const fm = fs.readFileSync(path.join(DOCS, bench, f), 'utf8').match(/^---\n([\s\S]*?)\n---/);
    const d = fm ? parseYaml(fm[1]) : {};
    const day = d.updated ?? d.date;
    if (day) lastmod.set(`/${bench}/${f.replace(/\.md$/, '')}/`, new Date(day).toISOString().slice(0, 10));
  }
}

export default defineConfig({
  site: 'https://shadowbw.com',
  outDir: process.env.OUT_DIR || './dist',
  integrations: [
    sitemap({
      serialize(item) {
        const day = lastmod.get(new URL(item.url).pathname);
        return day ? { ...item, lastmod: day } : item;
      },
    }),
    starlight({
      title: 'shadowbw lab notes',
      description: 'A public notebook of fixes with evidence: Omarchy on a Legion, and Linux, self-hosting and tooling.',
      favicon: '/favicon.ico',
      head: [
        { tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' } },
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', sizes: '180x180', href: '/favicon-180.png' } },
        { tag: 'link', attrs: { rel: 'manifest', href: '/site.webmanifest' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#fbfaf8', media: '(prefers-color-scheme: light)' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#171614', media: '(prefers-color-scheme: dark)' } },
      ],
      credits: false,
      lastUpdated: false,
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/shadowbw' }],
      // Fonts are self-hosted, latin subset only (no third-party requests): IBM Plex Sans,
      // Serif (headings) and Mono (machine literals) from @fontsource.
      customCss: [
        '@fontsource/ibm-plex-sans/latin-400.css',
        '@fontsource/ibm-plex-sans/latin-400-italic.css',
        '@fontsource/ibm-plex-sans/latin-600.css',
        '@fontsource/ibm-plex-serif/latin-500.css',
        '@fontsource/ibm-plex-mono/latin-400.css',
        '@fontsource/ibm-plex-mono/latin-600.css',
        './src/styles/custom.css',
        './src/styles/components.css',
        './src/styles/print.css',
      ],
      // No docs sidebar, no Prev/Next, a contents list only on long pages: src/lib/route-data.ts.
      routeMiddleware: './src/lib/route-data.ts',
      pagination: false,
      expressiveCode: {
        themes: [sbwDark, sbwLight],
        minSyntaxHighlightingColorContrast: 5.5,
        plugins: [pluginOutputBlocks()],
        styleOverrides: {
          borderRadius: '2px',
          borderWidth: '1px',
          borderColor: 'var(--sl-color-hairline)',
          codeFontFamily: 'var(--__sl-font-mono)',
          codeFontSize: '0.8125rem',
          codeLineHeight: '1.6',
          uiFontFamily: 'var(--__sl-font)',
          uiFontSize: '0.75rem',
          frames: {
            shadowColor: 'transparent',
            frameBoxShadowCssValue: 'none',
            editorBackground: 'var(--sbw-recess)',
            editorTabBarBackground: 'var(--sbw-recess)',
            editorActiveTabBackground: 'var(--sbw-recess)',
            editorActiveTabForeground: 'var(--sbw-muted)',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorActiveTabIndicatorBottomColor: 'transparent',
            editorTabBarBorderBottomColor: 'var(--sl-color-hairline)',
            terminalBackground: 'var(--sbw-recess)',
            terminalTitlebarBackground: 'var(--sbw-recess)',
            terminalTitlebarForeground: 'var(--sbw-muted)',
            terminalTitlebarBorderBottomColor: 'var(--sl-color-hairline)',
            terminalTitlebarDotsOpacity: '0',
            inlineButtonBorder: 'transparent',
            inlineButtonBackground: 'var(--sbw-recess)',
            inlineButtonForeground: 'var(--sbw-muted)',
          },
        },
      },
      components: {
        Header: './src/overrides/Header.astro',
        PageTitle: './src/overrides/PageTitle.astro',
        MarkdownContent: './src/overrides/MarkdownContent.astro',
        Footer: './src/overrides/Footer.astro',
        Head: './src/overrides/Head.astro',
      },
      sidebar: [
        { label: 'Omarchy on a Legion', items: [{ autogenerate: { directory: 'legion' } }] },
        { label: 'Linux, self-hosting & tooling', items: [{ autogenerate: { directory: 'lab' } }] },
        { label: 'About', items: [{ autogenerate: { directory: 'about' } }] },
      ],
      plugins: [starlightLinksValidator()],
    }),
    sbwMarkdown(),
  ],
});
