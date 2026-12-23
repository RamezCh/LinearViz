import { useState, useEffect, useRef } from 'react';
import { useStore } from '../../store/useStore';

const NONE = { step: 0, done: [] };

// The module this lesson belongs to, fixed when the lesson opens.
function useLessonId() {
  const [id] = useState(() => useStore.getState().currentModule);
  return id;
}

// Current step, remembered per module so learners come back to where they were.
export function useLessonStep(count) {
  const id = useLessonId();
  const saved = useStore((s) => s.lessonState?.[id]?.step ?? 0);
  const setLessonStep = useStore((s) => s.setLessonStep);
  const step = Math.min(Math.max(0, saved), count - 1);
  return [step, (next) => setLessonStep(id, next)];
}

/*
 * Tracks which steps the learner has completed (remembered per module).
 *
 * Each step may have `check(ctx, entry) => boolean`, where `ctx` is the
 * lesson's current state and `entry` is that state as it was when the step
 * opened. Checks start only after the step has finished setting itself up,
 * so a step can never tick because of what the previous step left behind
 * while it is still being replaced.
 * Returns the steps with `done` filled in (undefined for steps without a check).
 */
export function useGuidedSteps(steps, current, ctx) {
  const id = useLessonId();
  const done = useStore((s) => (s.lessonState?.[id] ?? NONE).done);
  const markStepDone = useStore((s) => s.markStepDone);
  const latest = useRef(ctx);
  const [entry, setEntry] = useState(null);

  useEffect(() => { latest.current = ctx; });
  useEffect(() => {
    const timer = setTimeout(() => setEntry({ step: current, ctx: latest.current }), 80);
    return () => clearTimeout(timer);
  }, [current]);

  const step = steps[current];
  const passing = Boolean(step?.check && entry?.step === current && step.check(ctx, entry.ctx));
  useEffect(() => { if (passing) markStepDone(id, current); }, [passing, id, current, markStepDone]);

  return steps.map((s, i) => ({ ...s, done: s.check ? done.includes(i) || (i === current && passing) : undefined }));
}
