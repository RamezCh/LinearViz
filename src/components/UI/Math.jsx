import katex from 'katex';
import { fmt } from '../../utils/format';

// Typesetting is the slowest part of redrawing a step, and dragging back and
// forth asks for the same formulas again and again, so results are kept.
const cache = new Map();
function typeset(tex) {
  let html = cache.get(tex);
  if (html === undefined) {
    html = katex.renderToString(tex, {
      throwOnError: false,
      strict: false,
      trust: ({ command }) => command === '\\htmlStyle', // only used for theme colours
    });
    if (cache.size > 500) cache.clear();
    cache.set(tex, html);
  }
  return html;
}

// Text with $...$ formulas in it.
export function InlineText({ text }) {
  return text.split(/(\$[^$]+\$)/g).map((part, i) => (part.startsWith('$') && part.endsWith('$') && part.length > 2
    ? <span key={i} dangerouslySetInnerHTML={{ __html: typeset(part.slice(1, -1)) }} />
    : part));
}

// "M = (a b; c d)" with column 1 in red (where î lands) and column 2 in green (ĵ).
const COLUMN = ['var(--color-red)', 'var(--color-emerald)'];
export function Matrix({ matrix, name = 'M' }) {
  const row = (r) => r.map((v, j) => `\\htmlStyle{color: ${COLUMN[j]}}{${fmt(v, 2)}}`).join(' & ');
  const tex = `${name} = \\begin{pmatrix} ${row(matrix[0])} \\\\ ${row(matrix[1])} \\end{pmatrix}`;
  return <span dangerouslySetInnerHTML={{ __html: typeset(tex) }} />;
}
