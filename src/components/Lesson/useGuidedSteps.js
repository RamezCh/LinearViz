import { useState, useEffect } from 'react';

/*
 * Tracks which steps the learner has completed.
 *
 * Each step may have `check(ctx) => boolean`. While a step is open its
 * check runs on every render with the lesson's current state (`ctx`);
 * the first time it passes, the step is marked done and stays done.
 * Returns the steps with `done` filled in (undefined for steps without
 * a check), ready for <StepCard>.
 */
export function useGuidedSteps(steps, current, ctx) {
  const [completed, setCompleted] = useState(() => new Set());
  const step = steps[current];
  const passing = step?.check ? Boolean(step.check(ctx)) : false;

  useEffect(() => {
    if (passing) {
      setCompleted(prev => (prev.has(current) ? prev : new Set(prev).add(current)));
    }
  }, [passing, current]);

  return steps.map((s, i) => ({
    ...s,
    done: s.check ? completed.has(i) || (i === current && passing) : undefined,
  }));
}
