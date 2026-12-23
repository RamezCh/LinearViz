import { useState } from 'react';
import { ArrowDown, Check, Lock, X } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useDialog } from '../Lesson/useDialog';
import { modules } from '../../data/modules';

// Why the next module follows from this one.
const LEADS_TO = {
  1: 'Combine scaled vectors to reach new points',
  2: 'A matrix records where the basis vectors î and ĵ land',
  3: 'Two transformations in a row are one matrix product',
  4: 'Every matrix scales areas by one number',
  5: 'If that number is not 0, the matrix can be undone',
  6: 'If there is no exact solution, take the closest one',
  7: 'Next question: which directions does a matrix leave alone?',
  8: 'Do the same for any matrix, with perpendicular directions',
};

export default function ConceptMap({ onClose }) {
  const currentModule = useStore((s) => s.currentModule);
  const unlocked = useStore((s) => s.unlockedModules);
  const progress = useStore((s) => s.moduleProgress);
  const setCurrentModule = useStore((s) => s.setCurrentModule);
  const resetProgress = useStore((s) => s.resetProgress);
  const [confirming, setConfirming] = useState(false);
  const ref = useDialog(true, onClose);
  const finished = modules.filter(m => progress[m.id]?.completed).length;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="veil absolute inset-0" onClick={onClose} />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Concept map"
        className="pop relative max-w-xl w-full max-h-full rounded-2xl overflow-y-auto p-5 outline-none"
        style={{ backgroundColor: 'var(--color-paper)', boxShadow: 'var(--shadow-xl)' }}>
        <div className="sticky -top-5 z-10 -mx-5 -mt-5 px-5 pt-5 pb-3 flex items-start justify-between" style={{ backgroundColor: 'var(--color-paper)' }}>
          <div>
            <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink)' }}>Concept Map</h2>
            <p className="text-sm" style={{ color: 'var(--color-neutral)' }}>How each idea leads to the next. {finished} of {modules.length} completed.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="row p-2 rounded-lg" style={{ color: 'var(--color-neutral)' }}><X className="w-5 h-5" /></button>
        </div>

        <ol>
          {modules.map((mod) => {
            const open = Boolean(unlocked[mod.id]);
            return (
              <li key={mod.id}>
                <button disabled={!open} aria-current={mod.id === currentModule ? 'page' : undefined}
                  onClick={() => { setCurrentModule(mod.id); onClose(); }}
                  className="row w-full text-left flex items-center gap-3 p-2.5 rounded-xl border"
                  style={{ borderColor: mod.id === currentModule ? 'var(--color-accent)' : 'var(--color-rule)' }}>
                  <span className="w-9 h-9 rounded-lg flex-shrink-0 flex items-center justify-center font-bold font-mono"
                    style={open ? { backgroundColor: mod.color, color: '#14100c' } : { backgroundColor: 'var(--color-paper-3)', color: 'var(--color-muted)' }}>{mod.id}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold" style={{ color: open ? 'var(--color-ink)' : 'var(--color-neutral)' }}>{mod.title}</span>
                    <span className="block text-sm" style={{ color: 'var(--color-neutral)' }}>{mod.description}</span>
                  </span>
                  {!open && <Lock className="w-4 h-4 flex-shrink-0" aria-label="Locked" style={{ color: 'var(--color-muted)' }} />}
                  {progress[mod.id]?.completed && <Check className="w-5 h-5 flex-shrink-0" aria-label="Completed" style={{ color: 'var(--color-emerald)' }} />}
                </button>
                {LEADS_TO[mod.id] && (
                  <p className="flex items-center gap-2 pl-5 py-1.5 text-sm" style={{ color: 'var(--color-accent)' }}>
                    <ArrowDown className="w-4 h-4 flex-shrink-0" aria-hidden="true" /> {LEADS_TO[mod.id]}
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-5 pt-4 border-t flex flex-wrap items-center gap-2 text-sm" style={{ borderColor: 'var(--color-rule)', color: 'var(--color-neutral)' }}>
          {confirming ? (
            <>
              <span className="flex-1">This clears all finished steps and locks modules 2 to 9 again.</span>
              <button onClick={() => setConfirming(false)} className="row px-3 py-1.5 rounded-lg font-semibold">Keep my progress</button>
              <button onClick={() => { resetProgress(); onClose(); }} className="lift px-3 py-1.5 rounded-lg font-semibold"
                style={{ backgroundColor: 'var(--color-red)', color: 'var(--color-paper)' }}>Clear it</button>
            </>
          ) : (
            <button onClick={() => setConfirming(true)} className="row px-3 py-1.5 rounded-lg font-semibold">Start over from the beginning</button>
          )}
        </div>
      </div>
    </div>
  );
}
