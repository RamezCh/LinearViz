import { Lightbulb, X } from 'lucide-react';

const TIP_INK = 'color-mix(in oklch, var(--color-amber) 60%, var(--color-ink))';

/*
 * One-line amber tip under the step bar, with optional "Try:" buttons.
 * tip: { text, presets?: [{ key, label }] }
 */
export default function QuickTip({ tip, visible, onHide, onShow, onTry, activeKey }) {
  if (!tip) return null;
  if (!visible) {
    return (
      <button onClick={onShow} className="mt-2 flex items-center gap-1 text-xs font-semibold" style={{ color: TIP_INK }}>
        <Lightbulb className="w-3.5 h-3.5" /> Show tip
      </button>
    );
  }
  return (
    <div className="mt-2 px-3 py-2 rounded-xl flex flex-wrap items-center gap-x-3 gap-y-1.5"
      style={{ backgroundColor: 'color-mix(in oklch, var(--color-amber) 14%, transparent)' }}>
      <Lightbulb className="w-4 h-4 flex-shrink-0" style={{ color: TIP_INK }} />
      <span className="text-sm flex-1 min-w-[12rem]" style={{ color: 'var(--color-ink-2)' }}>{tip.text}</span>
      {tip.presets?.map(p => (
        <button key={p.key} onClick={() => onTry?.(p.key)} className="px-2 py-1 text-xs font-semibold rounded-lg"
          style={activeKey === p.key
            ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }
            : { backgroundColor: 'var(--color-paper)', color: 'var(--color-ink)' }}>
          {p.label}
        </button>
      ))}
      <button onClick={onHide} aria-label="Hide tip" className="p-1 rounded-lg" style={{ color: 'var(--color-muted)' }}><X className="w-3.5 h-3.5" /></button>
    </div>
  );
}
