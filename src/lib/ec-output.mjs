// Expressive Code plugin: OUTPUT blocks (language `text`, `txt`, `output` or `plaintext`
// with an explicit fence language) get an "output" header label, no copy button and the
// `is-output` class (dashed left border, tabular numbers: see src/styles/components.css).
// Command blocks (bash, sh, lua, ini, …) keep the copy button.
const OUTPUT_LANGS = new Set(['text', 'txt', 'output', 'plaintext']);

const isOutput = (codeBlock) =>
  OUTPUT_LANGS.has(codeBlock.language) && codeBlock.metaOptions.getString('frame') === undefined;

export function pluginOutputBlocks() {
  return {
    name: 'sbw-output-blocks',
    hooks: {
      preprocessMetadata: ({ codeBlock }) => {
        if (!isOutput(codeBlock)) return;
        codeBlock.props.frame = 'code';
        if (codeBlock.props.title === undefined) codeBlock.props.title = 'output';
      },
      postprocessRenderedBlock: ({ codeBlock, renderData }) => {
        if (!isOutput(codeBlock)) return;
        const fig = renderData.blockAst;
        if (fig.type !== 'element') return;
        fig.properties.className = [...(fig.properties.className ?? []), 'is-output'];
        fig.properties.dataSbwOutput = '';
        fig.children = fig.children.filter(
          (c) => !(c.type === 'element' && (c.properties?.className ?? []).includes('copy')),
        );
      },
    },
  };
}
