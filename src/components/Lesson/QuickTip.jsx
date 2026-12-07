import { Lightbulb } from 'lucide-react';

/*
 * Amber tip under the step bar, with optional "Try:" buttons.
 * tip: { title, tip, action, presets: [{ key, label }] }
 */
export default function QuickTip({ tip, visible, onHide, onShow, onTry, activeKey }) {
  if (!tip) return null;
  if (!visible) {
    return (
      <button onClick={onShow} className="mt-2 flex items-center gap-1 text-xs" style={{ color: '#F59E0B' }}>
        <Lightbulb className="w-3 h-3" /> Show Tip
      </button>
    );
  }
  return (
    <div className="mt-2 p-3 rounded-xl" style={{ backgroundColor: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)' }}>
      <div className="flex items-start gap-2">
        <Lightbulb className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#F59E0B' }} />
        <div className="flex-1">
          <div className="font-semibold text-xs mb-1" style={{ color: '#F59E0B' }}>{tip.title}</div>
          <div className="text-xs mb-2" style={{ color: 'var(--color-muted)' }}>{tip.tip}</div>
          <div className="text-xs font-semibold" style={{ color: 'var(--color-ink)' }}>{tip.action}</div>
        </div>
        <button
          onClick={onHide}
          className="p-1 rounded-lg"
          aria-label="Hide tip"
          style={{ color: 'var(--color-muted)' }}
          onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--color-paper-3)'; }}
          onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
        >
          ✕
        </button>
      </div>
      {tip.presets?.length > 0 && (
        <div className="flex items-center gap-1 mt-2">
          <span className="text-xs" style={{ color: 'var(--color-muted)' }}>Try:</span>
          {tip.presets.map(p => (
            <button
              key={p.key}
              onClick={() => onTry?.(p.key)}
              className="px-2 py-1 text-xs font-semibold rounded-lg transition-all"
              style={activeKey === p.key
                ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }
                : { backgroundColor: 'var(--color-paper-2)', color: 'var(--color-ink)' }}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
