import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { InlineText } from '../UI/Math';

const DEFAULT_GRADIENT = 'linear-gradient(to right, rgba(75,150,200,0.06), rgba(75,200,150,0.06))';

/*
 * The guided "Learn" bar: step number, title, one or two sentences of
 * text (supports $...$ KaTeX), progress dots and back / next.
 *
 * Each step: { title, concept, action?, done? }
 *   action - what the learner should do now
 *   done   - true / false once the lesson checks the action; the action
 *            line only shows when `done` is set, and gets a tick when true
 * `children` render under the bar (e.g. a <QuickTip />).
 * `onFinish` adds a button on the last step (e.g. to open the module quiz).
 */
export default function StepCard({ steps, current, onChange, gradient = DEFAULT_GRADIENT, onFinish, finishLabel = 'Quiz', children }) {
  const step = steps[current];
  if (!step) return null;
  const hasPrev = current > 0;
  const hasNext = current < steps.length - 1;

  return (
    <div className="px-4 py-2.5 border-b flex-shrink-0" style={{ background: gradient, borderColor: 'var(--color-rule)' }}>
      <div className="flex items-center gap-3 max-w-full">
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)', fontFamily: 'var(--font-mono)' }}
          >
            {current + 1}
          </div>
          <span className="text-xs font-semibold" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
            / {steps.length}
          </span>
        </div>

        <div className="w-px h-8 flex-shrink-0" style={{ backgroundColor: 'var(--color-rule)' }} />

        <div className="flex-1 min-w-0 overflow-hidden">
          <h3 className="text-sm font-bold mb-0.5 truncate" style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-display)' }}>
            {step.title}
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--color-muted)', whiteSpace: 'pre-line' }}>
            <InlineText text={step.concept} />
          </p>
          {step.action && step.done !== undefined && (
            <div
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: step.done ? 'var(--color-emerald)' : 'var(--color-ink)' }}
            >
              {step.done
                ? <Check className="w-3.5 h-3.5" />
                : <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--color-accent)' }} />}
              {step.action}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={() => onChange(Math.max(0, current - 1))}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold transition-all"
            style={{
              backgroundColor: hasPrev ? 'var(--color-paper-2)' : 'transparent',
              color: hasPrev ? 'var(--color-ink)' : 'transparent',
              cursor: hasPrev ? 'pointer' : 'default',
            }}
            disabled={!hasPrev}
            aria-label="Previous step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1">
            {steps.map((s, i) => (
              <button
                key={i}
                onClick={() => onChange(i)}
                className="rounded-full transition-all duration-200"
                aria-label={`Step ${i + 1}: ${s.title}`}
                style={{
                  width: current === i ? '10px' : '5px',
                  height: '5px',
                  backgroundColor: current === i ? 'var(--color-accent)' : s.done ? 'var(--color-emerald)' : 'var(--color-rule)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>

          <button
            onClick={() => onChange(Math.min(steps.length - 1, current + 1))}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${hasNext && step.done ? 'lesson-next-ready' : ''}`}
            style={{
              backgroundColor: hasNext ? 'var(--color-accent)' : 'transparent',
              color: hasNext ? 'var(--color-paper)' : 'transparent',
              cursor: hasNext ? 'pointer' : 'default',
            }}
            disabled={!hasNext}
            aria-label="Next step"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {!hasNext && onFinish && (
            <button
              onClick={onFinish}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${step.done !== false ? 'lesson-next-ready' : ''}`}
              style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}
            >
              {finishLabel}
            </button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
