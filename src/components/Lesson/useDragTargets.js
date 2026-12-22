import { useState, useCallback } from 'react';

/*
 * Drag points (vector tips) on a usePlane canvas.
 *
 *   const drag = useDragTargets({ plane, targets: [{ id: 'v', at: [2, 1] }], onDrag: (id, x, y) => ... });
 *   <svg ref={svgRef} {...drag.handlers}>
 *
 * Pressing within `hitPx` screen pixels of a target starts dragging it; the
 * new position is snapped to `snap` world units. Middle-click or Alt+drag pans.
 */
export function useDragTargets({ plane, targets, onDrag, snap = 0.5, hitPx = 24 }) {
  const [dragging, setDragging] = useState(null);

  const snapTo = useCallback((v) => Math.round(v / snap) * snap, [snap]);

  const pick = useCallback((clientX, clientY) => {
    const w = plane.clientToWorld(clientX, clientY);
    let best = null;
    let bestDist = Infinity;
    for (const t of targets) {
      if (t.disabled) continue;
      const d = Math.hypot(w.x - t.at[0], w.y - t.at[1]) * plane.ppu;
      if (d < hitPx && d < bestDist) { best = t.id; bestDist = d; }
    }
    return best;
  }, [plane, targets, hitPx]);

  const moveTo = useCallback((clientX, clientY, id) => {
    const w = plane.clientToWorld(clientX, clientY);
    onDrag(id, snapTo(w.x), snapTo(w.y));
  }, [plane, onDrag, snapTo]);

  const onMouseDown = (e) => {
    if (plane.startPan(e)) return;
    const id = pick(e.clientX, e.clientY);
    if (id !== null) { e.preventDefault(); setDragging(id); }
  };
  const onMouseMove = (e) => {
    if (plane.movePan(e)) return;
    if (dragging !== null) moveTo(e.clientX, e.clientY, dragging);
  };
  const end = () => { plane.endPan(); setDragging(null); };
  const onTouchStart = (e) => {
    const t = e.touches[0];
    const id = pick(t.clientX, t.clientY);
    if (id !== null) setDragging(id);
  };
  const onTouchMove = (e) => {
    if (dragging === null) return;
    const t = e.touches[0];
    moveTo(t.clientX, t.clientY, dragging);
  };

  return {
    dragging,
    handlers: {
      onMouseDown, onMouseMove, onMouseUp: end, onMouseLeave: end,
      onTouchStart, onTouchMove, onTouchEnd: end,
      onWheel: plane.onWheel,
    },
  };
}
