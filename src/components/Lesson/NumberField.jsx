import { useState } from 'react';

/*
 * Number box that can be typed into naturally. While the learner types, the
 * raw text is kept as is ("-", "1.", "" are fine half-way states); the value
 * updates as soon as the text is a number. Accepts "," as decimal separator.
 * Arrow up / down changes the value by `step`.
 */
export default function NumberField({ value, onChange, min = -5, max = 5, step = 0.5, color = 'var(--color-ink)', ariaLabel, width }) {
  const [draft, setDraft] = useState(null);
  const shown = draft ?? String(Number(value.toFixed(2)));
  const clamp = (v) => Math.max(min, Math.min(max, v));

  const type = (raw) => {
    const text = raw.replace(',', '.').replace('−', '-');
    if (!/^-?\d*\.?\d*$/.test(text)) return;
    setDraft(text);
    const v = parseFloat(text);
    if (Number.isFinite(v)) onChange(clamp(v));
  };
  const nudge = (dir) => { setDraft(null); onChange(clamp(Number((value + dir * step).toFixed(4)))); };

  return (
    <input
      type="text"
      autoComplete="off"
      value={shown}
      aria-label={ariaLabel}
      onFocus={e => e.target.select()}
      onChange={e => type(e.target.value)}
      onBlur={() => setDraft(null)}
      onKeyDown={e => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'ArrowUp') { e.preventDefault(); nudge(1); }
        if (e.key === 'ArrowDown') { e.preventDefault(); nudge(-1); }
      }}
      className="lesson-number min-w-0 px-1 py-1.5 text-sm text-center rounded-lg font-mono"
      style={{ width: width ?? '100%', backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color }}
    />
  );
}
