import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

// Plan §6. Standing pages (no `bench`) use only `approved`; notes (with `bench`) get the full checks.
export const STATUSES = ['found', 'workaround', 'reported', 'fix-merged', 'resolved', 'wontfix'] as const;
export const LAB_TOPICS = ['backups', 'auth', 'proxy', 'dns-mail', 'network', 'other'] as const;

const extend = z.object({
  /** The owner's approval (§4). Unapproved pages never reach a production build or the publish repo. */
  approved: z.boolean().default(false),
  bench: z.enum(['legion', 'lab']).optional(),
  type: z.enum(['casebook', 'recipe']).optional(),
  date: z.coerce.date().optional(),
  updated: z.coerce.date().optional(),
  last_verified: z.coerce.date().optional(),
  verification: z.enum(['reproduced', 'from-logs']).optional(),
  status: z.enum(STATUSES).optional(),
  area: z.array(z.string()).default([]),
  topic: z.enum(LAB_TOPICS).optional(),
  upstream: z
    .array(z.object({ project: z.string(), url: z.string().default(''), state: z.string() }))
    .default([]),
  authorship: z.enum(['ai-drafted', 'human-written', 'human-written-ai-edited']).optional(),
  shadowbw_line: z.string().default(''),
  publish_after: z.coerce.date().optional(),
  /** Touches auth, exposure or backups: publish_after must be >= fixed_on + 30 days (§3 step 2, §8 #14). */
  sensitive: z.boolean().default(false),
  hardware: z.string().optional(),
  versions: z.record(z.string(), z.string()).optional(),
  applies_to: z.array(z.string()).optional(),
  stack: z.array(z.string()).optional(),
  fixed_on: z.coerce.date().optional(),
  /** PRIVATE: named sources and ledger path. Stripped by the export script, never rendered. */
  sources: z.array(z.string()).default([]),
  ledger: z.string().optional(),
});

type Data = z.infer<typeof extend> & { description?: string; draft: boolean; title: string };
const DAY = 86_400_000;

function checkNote(data: Data, ctx: z.RefinementCtx) {
  if (!data.bench) return;
  const need = (key: keyof Data, why = 'required for notes') => {
    if (data[key] === undefined || data[key] === '') ctx.addIssue({ code: 'custom', path: [key as string], message: `${String(key)} is ${why}` });
  };
  for (const k of ['description', 'type', 'date', 'last_verified', 'verification', 'authorship', 'publish_after'] as const) need(k);
  if (data.type === 'casebook') need('status', 'required for casebooks');
  if (data.type === 'recipe' && data.bench !== 'lab') ctx.addIssue({ code: 'custom', path: ['type'], message: 'recipes are lab-only' });
  if (data.bench === 'legion') need('hardware', 'required on the legion bench');
  if (data.bench === 'lab') {
    need('topic', 'required on the lab bench (index groups by topic)');
    if (data.type === 'casebook') need('fixed_on', 'required for lab casebooks');
    if (data.hardware || data.applies_to) ctx.addIssue({ code: 'custom', path: ['hardware'], message: 'hardware/applies_to are legion-only' });
    for (const [tool, v] of Object.entries(data.versions ?? {})) {
      if (!/^\d+(\.x)?$/.test(v)) ctx.addIssue({ code: 'custom', path: ['versions', tool], message: 'lab versions are major only (e.g. "8" or "8.x")' });
    }
  }
  const sensitive = data.sensitive || data.topic === 'auth' || data.topic === 'backups';
  if (sensitive && data.bench === 'lab' && data.fixed_on && data.publish_after) {
    if (data.publish_after.getTime() < data.fixed_on.getTime() + 30 * DAY)
      ctx.addIssue({ code: 'custom', path: ['publish_after'], message: 'auth/exposure/backup notes publish 30+ days after fixed_on' });
  }
}

/** Production gate: unapproved, draft or not-yet-due pages become Starlight drafts (excluded from prod builds). */
function gate<T extends Data>(data: T): T {
  const today = new Date();
  today.setUTCHours(23, 59, 59, 999);
  const notDue = data.publish_after ? data.publish_after.getTime() > today.getTime() : false;
  return { ...data, draft: data.draft || !data.approved || notDue };
}

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: (ctx) => docsSchema({ extend })(ctx).superRefine(checkNote as never).transform(gate as never),
  }),
};
