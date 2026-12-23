// Labelled range slider for lesson panels.
export default function Slider({ label, value, onChange, min, max, step = 0.5, color = 'var(--color-accent)', format = (v) => v, ariaLabel }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1" style={{ color: 'var(--color-neutral)' }}>
        <span>{label}</span>
        <span className="font-mono font-semibold" style={{ color }}>{format(value)}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="w-full" style={{ accentColor: color }}
        aria-label={ariaLabel || (typeof label === 'string' ? label : undefined)}
      />
    </div>
  );
}
