import { useState, useRef } from 'react';

/*
 * Move points (vector tips) on a usePlane canvas by mouse, finger or keyboard.
 *
 *   const drag = useDragTargets({ plane, targets: [{ id: 'v', at: [2, 1] }], onDrag: (id, x, y) => ... });
 *   <svg ref={svgRef} {...drag.handlers}>
 *     <DragHandle plane={plane} drag={drag} id="v" at={v} color={RED} />
 *
 * Pressing near a target (24 px, 36 px for a finger) starts dragging it; the
 * new position snaps to `snap` world units and stays inside the canvas.
 * Empty canvas: one finger moves the view, two fingers zoom. With a mouse,
 * middle-click or Alt+drag moves the view.
 */
export function useDragTargets({ plane, targets, onDrag, snap = 0.5 }) {
  const [dragging, setDragging] = useState(null);
  const last = useRef(null);            // last position sent, so equal ones cause no re-render
  const pointers = useRef(new Map());   // pointers now on the canvas
  const pinch = useRef(0);              // finger distance while zooming

  const snapTo = (v) => Math.round(v / snap) * snap + 0; // + 0 turns -0 into 0

  const pick = (e) => {
    const w = plane.clientToWorld(e.clientX, e.clientY);
    let best = null;
    let bestDist = e.pointerType === 'touch' ? 36 : 24;
    for (const t of targets) {
      if (t.disabled) continue;
      const d = Math.hypot(w.x - t.at[0], w.y - t.at[1]) * plane.ppu;
      if (d < bestDist) { best = t; bestDist = d; }
    }
    return best;
  };

  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (e) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId); // keep following outside the canvas
    if (pointers.current.size === 2) {
      setDragging(null);
      plane.endPan();
      pinch.current = spread();
      return;
    }
    if (plane.startPan(e)) return;
    const hit = e.button === 0 ? pick(e) : null;
    if (hit) {
      last.current = hit.at;
      setDragging(hit.id);
    } else if (e.pointerType === 'touch') {
      plane.startPan(e, true);
    }
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size >= 2) {
      const now = spread();
      if (pinch.current > 0 && now > 0) plane.zoomBy(now / pinch.current);
      pinch.current = now;
      return;
    }
    if (plane.movePan(e) || dragging === null) return;
    const box = e.currentTarget.getBoundingClientRect();
    const inside = (v, lo, hi) => Math.max(lo + 10, Math.min(hi - 10, v));
    const w = plane.clientToWorld(inside(e.clientX, box.left, box.right), inside(e.clientY, box.top, box.bottom));
    const at = [snapTo(w.x), snapTo(w.y)];
    if (last.current && at[0] === last.current[0] && at[1] === last.current[1]) return;
    last.current = at;
    onDrag(dragging, at[0], at[1]);
  };

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId);
    plane.endPan();
    setDragging(null);
  };

  // Arrow keys on a focused handle.
  const nudge = (id, dx, dy) => {
    const t = targets.find(x => x.id === id);
    if (t && !t.disabled) onDrag(id, snapTo(t.at[0] + dx * snap), snapTo(t.at[1] + dy * snap));
  };

  return {
    dragging,
    nudge,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
