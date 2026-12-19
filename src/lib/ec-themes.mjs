// Two quiet syntax themes for Expressive Code (replacing the GitHub defaults): code in ink,
// comments muted, strings one colour, numbers and constants another, keywords in bold.
// Backgrounds match --sbw-recess in src/styles/custom.css.
const make = (name, type, c) => ({
  name,
  type,
  colors: {
    'editor.background': c.bg,
    'editor.foreground': c.fg,
    'editor.selectionBackground': c.sel,
    'editorLineNumber.foreground': c.comment,
    'terminal.background': c.bg,
    'terminal.foreground': c.fg,
  },
  tokenColors: [
    { settings: { foreground: c.fg, background: c.bg } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: c.comment } },
    { scope: ['string', 'string.quoted', 'string.template', 'punctuation.definition.string', 'markup.inline.raw'], settings: { foreground: c.string } },
    { scope: ['constant.numeric', 'constant.language', 'constant.character', 'constant.other', 'variable.other.normal', 'variable.other.special', 'variable.parameter.positional', 'punctuation.definition.variable'], settings: { foreground: c.constant } },
    { scope: ['keyword', 'keyword.control', 'storage', 'storage.type', 'storage.modifier'], settings: { foreground: c.fg, fontStyle: 'bold' } },
    { scope: ['keyword.operator', 'punctuation'], settings: { foreground: c.fg, fontStyle: '' } },
    { scope: ['markup.heading', 'entity.name.section'], settings: { foreground: c.fg, fontStyle: 'bold' } },
    { scope: ['markup.deleted'], settings: { foreground: c.constant } },
    { scope: ['markup.inserted'], settings: { foreground: c.string } },
  ],
});

export const sbwLight = make('sbw-light', 'light', { bg: '#f3f1ec', fg: '#1b1a18', comment: '#5f5b54', string: '#2a6135', constant: '#7d4a12', sel: '#dfe7f2' });
export const sbwDark = make('sbw-dark', 'dark', { bg: '#22211e', fg: '#e6e2da', comment: '#a39e95', string: '#9fd0a7', constant: '#e3b47c', sel: '#25303f' });
