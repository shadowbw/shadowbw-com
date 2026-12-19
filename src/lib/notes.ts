import { getCollection, type CollectionEntry } from 'astro:content';

export type Doc = CollectionEntry<'docs'>;
export type Bench = 'legion' | 'lab';

export const SITE_TITLE = 'shadowbw lab notes';
export const CORRECTIONS_REPO = 'https://github.com/shadowbw/shadowbw-com';

export const BENCHES: Record<Bench, { title: string; short: string; blurb: string; standing: { href: string; label: string } }> = {
  legion: { title: 'Omarchy on a Legion', short: 'Legion', blurb: 'Hardware and distro problems on the Legion 5 15AGP11.', standing: { href: '/legion/machine/', label: 'The machine' } },
  lab: { title: 'Linux, self-hosting & tooling', short: 'Lab', blurb: 'Traps and fixes from Linux desktops, a small home lab, and the tools around them.', standing: { href: '/lab/overview/', label: 'The lab by role and tool' } },
};

/** Icon + lowercase text + border style carry the meaning; colour is decoration only.
 *  `recipe` is not a status but a note type; it gets a badge of its own. */
export const STATUS_META: Record<string, { label: string; word: string; heading: string; help: string }> = {
  found: { label: 'found', word: "Found", heading: 'Found', help: 'Problem confirmed, no workaround yet' },
  workaround: { label: 'workaround', word: "Workaround", heading: 'Workaround', help: 'A workaround exists; not fixed upstream' },
  reported: { label: 'reported', word: "Reported upstream", heading: 'Reported upstream', help: 'Reported to the upstream project' },
  'fix-merged': { label: 'fix-merged', word: "Fix merged", heading: 'Fix merged upstream', help: 'Fixed upstream, not yet released or verified here' },
  resolved: { label: 'resolved', word: "Resolved", heading: 'Resolved', help: 'Fixed and verified; workaround removed' },
  wontfix: { label: 'wontfix', word: "Won't fix", heading: "Won't fix", help: 'Upstream will not fix it' },
};
export const BADGE_KINDS = [...Object.keys(STATUS_META), 'recipe'] as const;
export const RECIPE_META = { label: 'recipe', word: 'Recipe', help: 'A how-to recipe, not a bug' };

/** Badge kind for a note: its status, or `recipe` for recipes without one. */
export const badgeKind = (d: Doc['data']) => d.status ?? (d.type === 'recipe' ? 'recipe' : undefined);

export const TOPIC_LABELS: Record<string, string> = {
  backups: 'Backups', auth: 'Auth', proxy: 'Proxy and tunnel', 'dns-mail': 'DNS and mail', network: 'Network', other: 'Other',
};

const isProd = import.meta.env.MODE === 'production';

/** Published notes (in dev: every note, so drafts can be previewed). */
export async function getNotes(bench?: Bench): Promise<Doc[]> {
  const notes = await getCollection('docs', ({ data }) => Boolean(data.bench) && (!bench || data.bench === bench) && (!isProd || data.draft === false));
  return notes.sort((a, b) => sortDate(b) - sortDate(a));
}

/** Publication date: a note goes out on or after `publish_after`, so the later of that and
 *  `date` (the date on the note itself, which can be the day of the incident). */
export const published = (n: Doc['data']) => {
  const d = n.date ?? new Date(0);
  return n.publish_after && n.publish_after.getTime() > d.getTime() ? n.publish_after : d;
};
export const sortDate = (n: Doc) => (n.data.updated ?? n.data.date ?? new Date(0)).getTime();
export const isoDate = (d?: Date) => (d ? d.toISOString().slice(0, 10) : '');
export const noteHref = (n: Doc) => `/${n.id}/`;

export function legionCounts(notes: Doc[]) {
  const c = { open: 0, reported: 0, fixed: 0, wontfix: 0 };
  for (const n of notes) {
    const s = n.data.status;
    if (s === 'found' || s === 'workaround') c.open++;
    else if (s === 'reported') c.reported++;
    else if (s === 'fix-merged' || s === 'resolved') c.fixed++;
    else if (s === 'wontfix') c.wontfix++;
  }
  return c;
}

export const METHOD_HREF = '/about/how-this-is-written/';

/** Other notes to read after `note`: same bench, most shared `area` words first, then newest. */
export function relatedNotes(note: Doc, all: Doc[], max = 4): Doc[] {
  const mine = new Set(note.data.area);
  const shared = (n: Doc) => n.data.area.filter((a) => mine.has(a)).length;
  return all
    .filter((n) => n.id !== note.id && n.data.bench === note.data.bench)
    .sort((a, b) => shared(b) - shared(a) || sortDate(b) - sortDate(a))
    .slice(0, max);
}

/** Disclosure line, plan §10. AI-drafted notes get one compact line of short sentences,
 *  followed by a link to the method page (`link: true`). */
export function disclosure(d: Doc['data']): { parts: string[]; link: boolean } {
  if (d.authorship === 'human-written') return { parts: ['Written by shadowbw.'], link: false };
  if (d.authorship === 'human-written-ai-edited')
    return { parts: ['Written by shadowbw, edited with help from Claude (an AI). — shadowbw'], link: false };
  if (d.verification === 'from-logs')
    return {
      parts: [
        'Drafted by Claude (an AI) from the original logs of a past incident on systems run by shadowbw',
        'Checked against those logs, not reproduced',
        'Reviewed and approved by shadowbw',
      ],
      link: true,
    };
  return {
    parts: [
      'Drafted by Claude (an AI) from logs of work on systems run by shadowbw',
      `Re-checked ${isoDate(d.last_verified)}`,
      'Reviewed and approved by shadowbw',
    ],
    link: true,
  };
}

/** `owner/repo#123` from a GitHub issue or pull request URL. */
export function upstreamRef(u: { project: string; url: string }): string {
  const m = u.url.match(/github\.com\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)/);
  return m ? `${m[1]}#${m[2]}` : u.project;
}

export const correctionsHref = (id: string) =>
  `${CORRECTIONS_REPO}/issues/new?title=${encodeURIComponent(`Correction: /${id}/`)}`;
