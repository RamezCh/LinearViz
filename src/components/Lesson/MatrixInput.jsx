// 2x2 matrix editor. First column red (where î lands), second green (ĵ).
const COLS = ['var(--color-red)', 'var(--color-emerald)'];
const NAMES = [['a', 'b'], ['c', 'd']];

export default function MatrixInput({ matrix, onChange, min = -5, max = 5, step = 0.5, label }) {
  const set = (i, j, raw) => {
    const v = parseFloat(raw);
    if (Number.isNaN(v)) return;
    const next = matrix.map(r => [...r]);
    next[i][j] = Math.max(min, Math.min(max, v));
    onChange(next);
  };
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label={label || 'Matrix'}>
      {[0, 1].map(i => [0, 1].map(j => (
        <div key={`${i}${j}`} className="flex items-center gap-1">
          <span className="text-xs font-bold w-3" style={{ color: COLS[j] }}>{NAMES[i][j]}</span>
          <input
            type="number" step={step} min={min} max={max}
            value={Number.isInteger(matrix[i][j]) ? matrix[i][j] : Number(matrix[i][j].toFixed(2))}
            onChange={e => set(i, j, e.target.value)}
            aria-label={`${label || 'Matrix'} ${NAMES[i][j]}`}
            className="flex-1 min-w-0 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
            style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: COLS[j] }}
          />
        </div>
      )))}
    </div>
  );
}
