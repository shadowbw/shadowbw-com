// Small hast steps for note pages, as a Sätteri hast plugin (Astro 7's Markdown processor).
// 1. Tables: wrapped in a focusable, horizontally scrolling container.
// 2. "Works / partial / broken" cells: an aria-hidden icon before the text (text unchanged).
// 2b. Header cells in a thead get scope="col".
// 3. The list right after the "History" heading becomes a timeline: date column + entry.
// Note content is not changed: only wrappers, classes and aria-hidden icons are added.

const svg = (inner) =>
  `<svg aria-hidden="true" class="sbw-cell-icon" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const CELL_ICONS = {
  works: svg('<circle cx="8" cy="8" r="5.5"/><path d="m5.6 8.1 1.7 1.7 3.2-3.4"/>'),
  partial: svg('<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" stroke="none"/>'),
  broken: svg('<circle cx="8" cy="8" r="5.5"/><path d="M5.75 5.75l4.5 4.5M10.25 5.75l-4.5 4.5"/>'),
};

const isEl = (n, tag) => n && n.type === 'element' && (!tag || n.tagName === tag);
const textOf = (n) => (n.type === 'text' ? n.value : (n.children ?? []).map(textOf).join(''));
const isHistoryHeading = (n) => {
  if (!isEl(n)) return false;
  const h = /^h[1-6]$/.test(n.tagName) ? n : (n.children ?? []).find((c) => isEl(c) && /^h[1-6]$/.test(c.tagName));
  return Boolean(h) && textOf(h).trim() === 'History';
};
const DATE = /^(\s*)(\d{4}-\d{2}-\d{2}):\s*/;

/** Copy of a History list with a <time> column; undefined if any item is not dated. */
function timeline(ul) {
  const copy = structuredClone(ul);
  const items = copy.children.filter((c) => isEl(c, 'li'));
  if (!items.length || !items.every((li) => DATE.test(textOf(li)))) return undefined;
  copy.properties = { ...copy.properties, className: [...(copy.properties?.className ?? []), 'sbw-timeline'] };
  items.forEach((li, i) => {
    const holder = isEl(li.children.find((c) => c.type !== 'text' || c.value.trim()), 'p') ? li.children.find((c) => isEl(c, 'p')) : li;
    const t = holder.children.find((c) => c.type === 'text' && c.value.trim());
    const m = t && t.value.match(DATE);
    if (!m) return;
    t.value = t.value.slice(m[0].length);
    li.children = [
      { type: 'element', tagName: 'time', properties: { dateTime: m[2], className: ['sbw-timeline__date'] }, children: [{ type: 'text', value: m[2] }] },
      { type: 'element', tagName: 'span', properties: { className: ['sr-only'] }, children: [{ type: 'text', value: ': ' }] },
      { type: 'element', tagName: 'div', properties: { className: ['sbw-timeline__body'] }, children: holder === li ? li.children : [holder, ...li.children.filter((c) => c !== holder)] },
    ];
    if (i === items.length - 1) li.properties = { ...li.properties, className: ['is-latest'] };
  });
  return copy;
}

export function sbwHastPlugin() {
  return {
    name: 'sbw-notes',
    element: [
      {
        filter: ['table'],
        visit(node, ctx) {
          ctx.wrapNode(node, { type: 'element', tagName: 'div', properties: { className: ['sbw-table-wrap'], tabIndex: 0, role: 'region', ariaLabel: 'Table (scrolls sideways)' }, children: [] });
        },
      },
      {
        filter: ['th'],
        visit(node, ctx) {
          const row = ctx.parent(node);
          const section = row && ctx.parent(row);
          if (section && section.tagName === 'thead' && !node.properties?.scope) node.properties = { ...node.properties, scope: 'col' };
        },
      },
      {
        filter: ['td'],
        visit(node, ctx) {
          const m = ctx.textContent(node).trim().match(/^(works|partial|broken)\b/i);
          if (m) ctx.prependChild(node, { type: 'raw', value: CELL_ICONS[m[1].toLowerCase()] });
        },
      },
      {
        filter: ['ul'],
        visit(node, ctx) {
          const parent = ctx.parent(node);
          const idx = ctx.indexOf(node);
          if (!parent || idx === undefined) return;
          let j = idx - 1;
          while (j >= 0 && parent.children[j].type === 'text' && !parent.children[j].value.trim()) j--;
          if (j < 0 || !isHistoryHeading(parent.children[j])) return;
          return timeline(node);
        },
      },
    ],
  };
}

/** Astro integration: registers the plugin on the Sätteri processor (as Starlight does). */
export default function sbwMarkdown() {
  return {
    name: 'sbw-markdown',
    hooks: {
      'astro:config:setup': ({ config, logger }) => {
        const p = config.markdown?.processor;
        if (p?.name === 'satteri' && Array.isArray(p.options?.hastPlugins)) p.options.hastPlugins.push(sbwHastPlugin());
        else logger.warn('Markdown processor is not Sätteri: table wrappers and the History timeline are off.');
      },
    },
  };
}
