import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { InlineText } from '../UI/Math';

const DEFAULT_GRADIENT = 'linear-gradient(to right, rgba(75,150,200,0.06), rgba(75,200,150,0.06))';

/*
 * The guided "Learn" bar: step number, title, one or two sentences of
 * text (supports $...$ KaTeX), progress dots and back / next.
 *
 * Each step: { title, concept, action?, done? }
 *   action - what the learner should do now
 *   done   - true / false for steps with a check; the task line gets a tick when true
 * `children` render under the bar (e.g. a <QuickTip />).
 * `onFinish` adds a button on the last step (e.g. to open the module quiz).
 */
export default function StepCard({ steps, current, onChange, gradient = DEFAULT_GRADIENT, onFinish, finishLabel = 'Take the quiz', children }) {
  const step = steps[current];
  if (!step) return null;
  const hasPrev = current > 0;
  const hasNext = current < steps.length - 1;
  const arrow = (enabled, primary) => ({
    backgroundColor: !enabled ? 'transparent' : primary ? 'var(--color-accent)' : 'var(--color-paper-2)',
    color: !enabled ? 'var(--color-rule)' : primary ? 'var(--color-paper)' : 'var(--color-ink)',
    cursor: enabled ? 'pointer' : 'default',
  });

  return (
    <div className="px-4 py-3 border-b flex-shrink-0" style={{ background: gradient, borderColor: 'var(--color-rule)' }}>
      <div className="flex flex-wrap md:flex-nowrap items-center gap-x-3 gap-y-2">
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

        <div className="order-3 md:order-none basis-full md:basis-0 flex-1 min-w-0" aria-live="polite">
          <h3 className="text-base font-bold mb-0.5" style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-display)' }}>
            {step.title}
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--color-ink-2)', maxWidth: '52rem' }}>
            <InlineText text={step.concept} />
          </p>
          {step.action && step.done !== undefined && (
            <div
              className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold px-2.5 py-1 rounded-lg"
              style={{
                color: step.done ? 'var(--color-emerald)' : 'var(--color-ink)',
                backgroundColor: step.done
                  ? 'color-mix(in oklch, var(--color-emerald) 12%, transparent)'
                  : 'color-mix(in oklch, var(--color-accent) 12%, transparent)',
              }}
            >
              {step.done
                ? <Check className="w-4 h-4 flex-shrink-0" />
                : <span className="whitespace-nowrap" style={{ color: 'var(--color-accent)' }}>Try it:</span>}
              <span>{step.action}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0 ml-auto">
          <button onClick={() => onChange(current - 1)} disabled={!hasPrev} aria-label="Previous step" title="Previous step"
            className="px-2.5 py-1.5 rounded-lg" style={arrow(hasPrev, false)}>
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center">
            {steps.map((s, i) => (
              <button key={i} onClick={() => onChange(i)} title={`${i + 1}. ${s.title}`}
                aria-label={`Step ${i + 1}: ${s.title}`} aria-current={i === current ? 'step' : undefined}
                className="px-[3px] py-2">
                <span className="block rounded-full transition-all duration-200" style={{
                  width: current === i ? '14px' : '7px',
                  height: '7px',
                  backgroundColor: current === i ? 'var(--color-accent)' : s.done ? 'var(--color-emerald)' : 'var(--color-rule-2)',
                }} />
              </button>
            ))}
          </div>

          {hasNext || !onFinish ? (
            <button onClick={() => onChange(current + 1)} disabled={!hasNext} aria-label="Next step" title="Next step"
              className={`px-2.5 py-1.5 rounded-lg ${hasNext && step.done ? 'lesson-next-ready' : ''}`} style={arrow(hasNext, true)}>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button onClick={onFinish}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${step.done !== false ? 'lesson-next-ready' : ''}`}
              style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}>
              {finishLabel}
            </button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
