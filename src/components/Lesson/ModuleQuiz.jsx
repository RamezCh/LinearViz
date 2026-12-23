import { useState } from 'react';
import { Check, X, ArrowRight, RotateCcw } from 'lucide-react';
import { InlineText } from '../UI/Math';
import { useDialog } from './useDialog';
import { useStore } from '../../store/useStore';
import { modules } from '../../data/modules';

/*
 * End-of-module check. questions: [{ q, options: [..], answer: index, why }]
 * Answers are shown in a random order, new each time the quiz opens.
 * Text supports $...$ KaTeX. Passing (all correct) marks the module complete
 * and unlocks the next one.
 */
const shuffled = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export default function ModuleQuiz({ questions, onClose }) {
  const currentModule = useStore((s) => s.currentModule);
  const completeCurrentModule = useStore((s) => s.completeCurrentModule);
  const setCurrentModule = useStore((s) => s.setCurrentModule);
  const dialog = useDialog(true, onClose);
  const [picked, setPicked] = useState(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const [solved, setSolved] = useState(() => questions.map(() => false)); // right in an earlier try: stays locked
  const [orders] = useState(() => questions.map(q => shuffled(q.options.length)));

  const allAnswered = picked.every(p => p !== null);
  const correct = picked.map((p, i) => p === questions[i].answer);
  const passed = checked && correct.every(Boolean);
  const next = modules.find(m => m.id === currentModule + 1);

  const check = () => {
    setChecked(true);
    if (questions.every((q, i) => picked[i] === q.answer)) completeCurrentModule();
  };
  const retry = () => {
    setSolved(correct);
    setPicked(p => p.map((v, i) => (v === questions[i].answer ? v : null)));
    setChecked(false);
  };
  const missed = correct.filter(c => !c).length;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'color-mix(in oklch, var(--color-paper) 70%, transparent)' }}>
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Module quiz"
        className="pop w-full max-w-xl max-h-full overflow-y-auto rounded-2xl p-5 outline-none"
        style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', boxShadow: 'var(--shadow-lg, var(--shadow-md))' }}>
        <div className="flex items-start justify-between mb-1">
          <h2 className="text-lg font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink)' }}>Check your understanding</h2>
          <button onClick={onClose} aria-label="Close quiz" className="p-1 rounded-lg" style={{ color: 'var(--color-neutral)' }}><X className="w-4 h-4" /></button>
        </div>
        <p className="text-sm mb-4" style={{ color: 'var(--color-neutral)' }}>
          Answer all {questions.length} correctly to complete this module{next ? ` and unlock ${next.title}` : ''}.
        </p>

        <ol className="space-y-4">
          {questions.map((q, i) => (
            <li key={i}>
              <div className="text-sm font-semibold mb-2" style={{ color: 'var(--color-ink)' }}>
                {i + 1}. <InlineText text={q.q} />
              </div>
              <div className="space-y-1.5">
                {orders[i].map((j) => {
                  const opt = q.options[j];
                  const chosen = picked[i] === j;
                  const showRight = (checked || solved[i]) && chosen && j === q.answer;
                  const showWrong = checked && chosen && j !== q.answer;
                  return (
                    <button
                      key={j}
                      disabled={solved[i] || (checked && correct[i])}
                      onClick={() => { if (!checked) setPicked(p => p.map((v, k) => (k === i ? j : v))); }}
                      aria-pressed={chosen}
                      className="w-full text-left text-sm px-3 py-2 rounded-lg border flex items-center gap-2 transition-all"
                      style={{
                        borderColor: showRight ? 'var(--color-emerald)' : showWrong ? 'var(--color-red)' : chosen ? 'var(--color-accent)' : 'var(--color-rule)',
                        backgroundColor: showRight ? 'color-mix(in oklch, var(--color-emerald) 12%, transparent)'
                          : showWrong ? 'color-mix(in oklch, var(--color-red) 10%, transparent)'
                          : chosen ? 'color-mix(in oklch, var(--color-accent) 10%, transparent)' : 'var(--color-paper)',
                        color: 'var(--color-ink)',
                      }}
                    >
                      <span className="w-4 flex-shrink-0">
                        {showRight ? <Check className="w-4 h-4" style={{ color: 'var(--color-emerald)' }} />
                          : showWrong ? <X className="w-4 h-4" style={{ color: 'var(--color-red)' }} /> : null}
                      </span>
                      <InlineText text={opt} />
                    </button>
                  );
                })}
              </div>
              {checked && picked[i] !== null && (
                <p className="text-sm mt-1.5" style={{ color: correct[i] ? 'var(--color-emerald)' : 'var(--color-neutral)' }}>
                  {correct[i] ? 'Correct. ' : 'Not quite. '}<InlineText text={q.why} />
                </p>
              )}
            </li>
          ))}
        </ol>

        <div className="flex justify-end gap-2 mt-5">
          {!checked && (
            <button onClick={check} disabled={!allAnswered}
              className="px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ backgroundColor: allAnswered ? 'var(--color-accent)' : 'var(--color-paper-2)', color: allAnswered ? 'var(--color-paper)' : 'var(--color-neutral)' }}>
              Check answers
            </button>
          )}
          {checked && !passed && (
            <button onClick={retry} className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}>
              <RotateCcw className="w-4 h-4" /> Try {missed === 1 ? 'that one' : `those ${missed}`} again
            </button>
          )}
          {passed && (
            <>
              <span className="self-center text-sm font-semibold mr-auto" style={{ color: 'var(--color-emerald)' }}>{next ? 'Module complete!' : 'That was the last quiz. You made it through all nine modules!'}</span>
              {next ? (
                <button onClick={() => setCurrentModule(next.id)} className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5"
                  style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}>
                  Next: {next.title} <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}>
                  Finish
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
