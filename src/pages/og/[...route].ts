import { getCollection } from 'astro:content';
import { OGImageRoute } from 'astro-og-canvas';

// Same production filter as Starlight: drafts get no image.
const entries = await getCollection('docs', ({ data }) => import.meta.env.MODE !== 'production' || data.draft === false);
// Notes: the description line is the ledger line "status · /bench/ · Last verified YYYY-MM-DD"
// (astro-og-canvas draws only a title and one text block, so this sits under the title).
const ledger = (data: (typeof entries)[number]['data']) => {
  const kind = data.status ?? (data.type === 'recipe' ? 'recipe' : undefined);
  const verified = data.last_verified ? `Last verified ${data.last_verified.toISOString().slice(0, 10)}` : '';
  return [kind, `/${data.bench}/`, verified].filter(Boolean).join('  ·  ');
};
const pages = Object.fromEntries(entries.map(({ id, data }) => [id, { title: data.title, description: data.bench ? ledger(data) : data.description ?? '' }]));

export const { getStaticPaths, GET } = await OGImageRoute({
  pages,
  getImageOptions: (_path, page: { title: string; description: string }) => ({
    title: page.title,
    description: page.description,
    // Brand: obsidian background with the mark and lowercase wordmark (pre-rendered), orange accent, light-gray text.
    bgGradient: [[18, 20, 23]],
    bgImage: { path: './src/assets/brand/og-background.png', fit: 'none', position: 'start' },
    // the orange inline-start bar is part of the background image (a border would be painted under it)
    padding: 70,
    fonts: [
      './node_modules/@fontsource/inter/files/inter-latin-400-normal.woff',
      './node_modules/@fontsource/inter/files/inter-latin-700-normal.woff',
      './node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff',
    ],
    font: {
      title: { families: ['Inter'], weight: 'Bold', size: 60, color: [230, 234, 240], lineHeight: 1.15 },
      description: { families: ['JetBrains Mono'], size: 28, color: [139, 148, 158], lineHeight: 1.6 },
    },
  }),
});
