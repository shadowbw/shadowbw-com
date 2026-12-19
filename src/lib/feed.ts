import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { BENCHES, getNotes, noteHref, SITE_TITLE, type Bench } from './notes';

export async function feed(context: APIContext, bench?: Bench) {
  const notes = await getNotes(bench);
  return rss({
    title: bench ? `${SITE_TITLE}: ${BENCHES[bench].title}` : SITE_TITLE,
    description: bench ? BENCHES[bench].blurb : 'Fixes with evidence: Omarchy on a Legion, and Linux, self-hosting and tooling.',
    site: context.site!,
    items: notes.map((n) => ({
      title: n.data.title,
      description: n.data.description,
      pubDate: n.data.updated ?? n.data.date,
      link: noteHref(n),
      categories: [n.data.bench!, ...n.data.area],
    })),
  });
}
