import NumberField from './NumberField';

// 2x2 matrix editor. First column red (where î lands), second green (ĵ).
const COLS = ['var(--color-red)', 'var(--color-emerald)'];
const NAMES = [['a', 'b'], ['c', 'd']];

export default function MatrixInput({ matrix, onChange, min = -5, max = 5, step = 0.5, label }) {
  const set = (i, j, v) => onChange(matrix.map((r, p) => r.map((x, q) => (p === i && q === j ? v : x))));
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label={label || 'Matrix'}>
      {[0, 1].map(i => [0, 1].map(j => (
        <div key={`${i}${j}`} className="flex items-center gap-1">
          <span className="text-xs font-bold w-3" style={{ color: COLS[j] }}>{NAMES[i][j]}</span>
          <NumberField value={matrix[i][j]} onChange={(v) => set(i, j, v)} min={min} max={max} step={step}
            color={COLS[j]} ariaLabel={`${label || 'Matrix'} ${NAMES[i][j]}`} />
        </div>
      )))}
    </div>
  );
}
