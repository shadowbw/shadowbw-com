import { getCollection } from 'astro:content';
import { OGImageRoute } from 'astro-og-canvas';
import { BENCHES, RECIPE_META, STATUS_META, type Bench } from '../../lib/notes';

// Same production filter as Starlight: drafts get no image.
const entries = await getCollection('docs', ({ data }) => import.meta.env.MODE !== 'production' || data.draft === false);
// Notes: the description line is the ledger line "status · /bench/ · Last verified YYYY-MM-DD"
// (astro-og-canvas draws only a title and one text block, so this sits under the title).
// Notes: the line under the title is "Status · Bench · verified YYYY-MM-DD"
// (astro-og-canvas draws only a title and one text block).
const ledger = (data: (typeof entries)[number]['data']) => {
  const kind = data.status ? STATUS_META[data.status].word : data.type === 'recipe' ? RECIPE_META.word : undefined;
  const verified = data.last_verified ? `verified ${data.last_verified.toISOString().slice(0, 10)}` : '';
  return [kind, BENCHES[data.bench as Bench].title, verified].filter(Boolean).join('  ·  ');
};
const pages = Object.fromEntries(entries.map(({ id, data }) => [id, { title: data.title, description: data.bench ? ledger(data) : data.description ?? '' }]));

export const { getStaticPaths, GET } = await OGImageRoute({
  pages,
  getImageOptions: (_path, page: { title: string; description: string }) => ({
    title: page.title,
    description: page.description,
    // Paper card: the hairline, mark and wordmark at the bottom are in the pre-rendered
    // background (scripts/gen-brand.mjs); title in the heading serif, facts line in the sans.
    bgGradient: [[251, 250, 248]],
    bgImage: { path: './src/assets/brand/og-background.png', fit: 'none', position: 'start' },
    padding: 80,
    fonts: [
      './node_modules/@fontsource/ibm-plex-serif/files/ibm-plex-serif-latin-500-normal.woff',
      './node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff',
    ],
    font: {
      title: { families: ['IBM Plex Serif'], weight: 'Medium', size: 58, color: [27, 26, 24], lineHeight: 1.18 },
      description: { families: ['IBM Plex Sans'], size: 28, color: [95, 91, 84], lineHeight: 1.6 },
    },
  }),
});
