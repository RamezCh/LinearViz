import { useState, useEffect } from 'react';

/*
 * Drives a one-shot animation. While `playing` is true, returns progress
 * from 0 to 1 over `durationMs`, then stays at 1. Changing `runKey`
 * restarts it (use a counter for a "Replay" button).
 */
export function useAnimationClock(playing, durationMs, runKey = 0) {
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!playing) {
      setT(0);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / durationMs);
      setT(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, durationMs, runKey]);

  return t;
}

// Progress of one stage inside a timeline: 0 before `from`, 1 after `to`, eased between.
export function stage(t, from, to) {
  if (t <= from) return 0;
  if (t >= to) return 1;
  const x = (t - from) / (to - from);
  return x * x * (3 - 2 * x);
}
