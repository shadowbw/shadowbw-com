// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import sbwMarkdown from './src/lib/sbw-markdown.mjs';
import { pluginOutputBlocks } from './src/lib/ec-output.mjs';

// Expressive Code themes matched to the site tokens (src/styles/custom.css): the editor
// background is set on the theme itself, so EC's automatic contrast check (5.5:1) runs
// against the real background.
const ecBg = { dark: '#171a1f', light: '#dfe4eb' };

export default defineConfig({
  site: 'https://shadowbw.com',
  outDir: process.env.OUT_DIR || './dist',
  integrations: [
    starlight({
      title: 'shadowbw lab notes',
      description: 'A public notebook of fixes with evidence: Omarchy on a Legion, and Linux, self-hosting and tooling.',
      logo: {
        dark: './src/assets/brand/mark-on-dark-128.png',
        light: './src/assets/brand/mark-on-light-128.png',
        alt: '',
        replacesTitle: false,
      },
      favicon: '/favicon.ico',
      head: [
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', sizes: '180x180', href: '/favicon-180.png' } },
        { tag: 'link', attrs: { rel: 'manifest', href: '/site.webmanifest' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#121417' } },
      ],
      credits: false,
      lastUpdated: false,
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/shadowbw' }],
      // Fonts are self-hosted from @fontsource (no third-party requests).
      customCss: [
        '@fontsource/inter/400.css',
        '@fontsource/inter/600.css',
        '@fontsource/inter/700.css',
        '@fontsource/jetbrains-mono/400.css',
        '@fontsource/jetbrains-mono/700.css',
        './src/styles/custom.css',
        './src/styles/components.css',
        './src/styles/print.css',
      ],
      expressiveCode: {
        themes: ['github-dark-default', 'github-light-default'],
        minSyntaxHighlightingColorContrast: 5.5,
        customizeTheme: (theme) => {
          const bg = theme.type === 'dark' ? ecBg.dark : ecBg.light;
          theme.bg = bg;
          theme.colors['editor.background'] = bg;
          return theme;
        },
        plugins: [pluginOutputBlocks()],
        styleOverrides: {
          borderRadius: '4px',
          borderWidth: '1px',
          borderColor: 'var(--sl-color-hairline)',
          codeFontFamily: 'var(--__sl-font-mono)',
          codeFontSize: '0.8125rem',
          codeLineHeight: '1.6',
          uiFontFamily: 'var(--__sl-font-mono)',
          uiFontSize: '0.75rem',
          frames: {
            shadowColor: 'transparent',
            frameBoxShadowCssValue: 'none',
            editorBackground: 'var(--sbw-surface-subtle)',
            editorTabBarBackground: 'var(--sbw-surface)',
            editorActiveTabBackground: 'var(--sbw-surface)',
            editorActiveTabForeground: 'var(--sbw-muted)',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorActiveTabIndicatorBottomColor: 'transparent',
            editorTabBarBorderBottomColor: 'var(--sl-color-hairline)',
            terminalBackground: 'var(--sbw-surface-subtle)',
            terminalTitlebarBackground: 'var(--sbw-surface)',
            terminalTitlebarForeground: 'var(--sbw-muted)',
            terminalTitlebarBorderBottomColor: 'var(--sl-color-hairline)',
            terminalTitlebarDotsOpacity: '0',
            inlineButtonBorder: 'var(--sl-color-hairline)',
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
