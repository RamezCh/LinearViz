import { memo } from 'react';
import { fmt } from '../../utils/format';

// Grid and axes only change with the view, so they are skipped while a vector is dragged.
const sameView = (a, b) => a.plane.toCanvas === b.plane.toCanvas && a.showOriginLabel === b.showOriginLabel;

// Unit grid lines covering the visible area.
export const PlaneGrid = memo(function PlaneGrid({ plane }) {
  const { size, pan, ppu, toCanvas, extent } = plane;
  const { w, h } = size;
  const visX = (w / 2) / ppu + Math.abs(pan.x) / ppu + 1;
  const visY = (h / 2) / ppu + Math.abs(pan.y) / ppu + 1;
  const max = Math.ceil(Math.max(visX, visY, extent));
  const lines = [];
  for (let i = -max; i <= max; i++) {
    const px = toCanvas(i, 0);
    if (px.x >= 0 && px.x <= w) {
      lines.push(<line key={`v${i}`} x1={px.x} y1={0} x2={px.x} y2={h} stroke="var(--color-rule)" strokeWidth="1" />);
    }
    const py = toCanvas(0, i);
    if (py.y >= 0 && py.y <= h) {
      lines.push(<line key={`h${i}`} x1={0} y1={py.y} x2={w} y2={py.y} stroke="var(--color-rule)" strokeWidth="1" />);
    }
  }
  return <g>{lines}</g>;
}, sameView);

// Axes, origin marker and x / y labels.
export const PlaneAxes = memo(function PlaneAxes({ plane, showOriginLabel = true }) {
  const origin = plane.toCanvas(0, 0);
  const { w, h } = plane.size;
  return (
    <g>
      <line x1={0} y1={origin.y} x2={w} y2={origin.y} stroke="var(--color-neutral)" strokeWidth="1.5" opacity="0.4" />
      <line x1={origin.x} y1={0} x2={origin.x} y2={h} stroke="var(--color-neutral)" strokeWidth="1.5" opacity="0.4" />
      <line x1={origin.x - 12} y1={origin.y} x2={origin.x + 12} y2={origin.y} stroke="var(--color-neutral)" strokeWidth="2.5" opacity="0.9" />
      <line x1={origin.x} y1={origin.y - 12} x2={origin.x} y2={origin.y + 12} stroke="var(--color-neutral)" strokeWidth="2.5" opacity="0.9" />
      <circle cx={origin.x} cy={origin.y} r={7} fill="var(--color-accent)" />
      <circle cx={origin.x} cy={origin.y} r={3.5} fill="var(--color-paper)" />
      <text x={w - 14} y={origin.y - 10} fill="var(--color-neutral)" fontSize="11" fontWeight="600"
        fontFamily="var(--font-mono)" textAnchor="end" opacity="0.7">x</text>
      <text x={origin.x + 12} y={16} fill="var(--color-neutral)" fontSize="11" fontWeight="600"
        fontFamily="var(--font-mono)" textAnchor="start" opacity="0.7">y</text>
      {showOriginLabel && (
        <text x={origin.x + 16} y={origin.y + 20} fill="var(--color-neutral)" fontSize="12" fontWeight="600"
          fontFamily="var(--font-mono)" dominantBaseline="auto">
          (0, 0)
        </text>
      )}
    </g>
  );
}, sameView);

// Arrow between two screen points, with a triangular head.
export function Arrow({ from, to, color, width = 3, dashed = false, minLength = 3 }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < minLength) return null;
  const a = Math.atan2(dy, dx);
  const headLen = Math.min(14, len * 0.3);
  const ha = Math.PI / 6;
  return (
    <g>
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y}
        stroke={color} strokeWidth={width} strokeDasharray={dashed ? '8 4' : undefined} strokeLinecap="round" />
      <polygon
        points={`${to.x},${to.y} ${to.x - headLen * Math.cos(a - ha)},${to.y - headLen * Math.sin(a - ha)} ${to.x - headLen * Math.cos(a + ha)},${to.y - headLen * Math.sin(a + ha)}`}
        fill={color} />
    </g>
  );
}

// A vector drawn from `from` (world coords, default origin) to `to`,
// with a bold name at the tip and optional small coordinates under it.
// The label sits beyond the tip, on a paper-coloured halo so lines never cross it out.
export function VectorArrow({ plane, to, from = [0, 0], color, label, showCoords = false, width = 3, dashed = false, labelOffset }) {
  const a = plane.toCanvas(from[0], from[1]);
  const b = plane.toCanvas(to[0], to[1]);
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const dir = [(b.x - a.x) / len, (b.y - a.y) / len];
  // Near the right edge the label goes on the other side, so it is never cut off.
  const cut = b.x < plane.size.w && b.x + 24 + (label?.length ?? 0) * 9 > plane.size.w;
  const [ox, oy] = (cut ? [-16, -22] : null) ?? labelOffset ?? (len < 4 ? [16, -20] : null) ?? [dir[0] * 16, dir[1] * 16 - (showCoords && dir[1] < 0 ? 12 : 0)];
  const anchor = cut ? 'end' : labelOffset || len < 4 || dir[0] > 0.3 ? 'start' : dir[0] < -0.3 ? 'end' : 'middle';
  const halo = { stroke: 'var(--color-paper)', strokeWidth: 4, strokeLinejoin: 'round', paintOrder: 'stroke', pointerEvents: 'none' };
  return (
    <g>
      <Arrow from={a} to={b} color={color} width={width} dashed={dashed} />
      {label && (
        <text x={b.x + ox} y={b.y + oy} textAnchor={anchor} {...halo} fill={color} fontSize="14" fontWeight="700"
          fontFamily="var(--font-mono)" dominantBaseline="middle">{label}</text>
      )}
      {showCoords && (
        <text x={b.x + ox} y={b.y + oy + 15} textAnchor={anchor} {...halo} fill="var(--color-neutral)" fontSize="11"
          fontFamily="var(--font-mono)" dominantBaseline="middle">
          ({fmt(to[0] - from[0])}, {fmt(to[1] - from[1])})
        </text>
      )}
    </g>
  );
}

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

// A round grab handle drawn at a vector tip, to show it can be dragged.
// `drag` comes from useDragTargets. Tab reaches the handle, arrow keys move it.
export function DragHandle({ plane, drag, id, at, color, label = id }) {
  const p = plane.toCanvas(at[0], at[1]);
  const onKeyDown = (e) => {
    const step = ARROWS[e.key];
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); // also tells the step bar that this key is taken
    drag.nudge(id, step[0], step[1]);
  };
  return (
    <g pointerEvents="none" className="drag-handle" tabIndex={0} onKeyDown={onKeyDown}
      role="slider" aria-label={`${label}: move with the arrow keys`} aria-valuenow={at[0]} aria-valuetext={`${fmt(at[0])}, ${fmt(at[1])}`}>
      <circle className="ring" cx={p.x} cy={p.y} r={14} fill="none" stroke="none" strokeWidth="3" />
      <circle cx={p.x} cy={p.y} r={drag.dragging === id ? 9 : 7} fill="var(--color-paper)" stroke={color} strokeWidth="2.5" />
      <circle cx={p.x} cy={p.y} r={2.5} fill={color} />
    </g>
  );
}

// Grid lines after applying `matrix` (2x2) to the plane, so learners see how
// the whole grid moves. Draw <PlaneGrid> underneath as the faint "before".
export function TransformedGrid({ plane, matrix, color = 'var(--color-accent)', opacity = 0.35, extent = 8 }) {
  const [[a, b], [c, d]] = matrix;
  const map = (x, y) => plane.toCanvas(a * x + b * y, c * x + d * y);
  const lines = [];
  for (let i = -extent; i <= extent; i++) {
    const v1 = map(i, -extent), v2 = map(i, extent);
    const h1 = map(-extent, i), h2 = map(extent, i);
    const axis = i === 0;
    lines.push(<line key={`tv${i}`} x1={v1.x} y1={v1.y} x2={v2.x} y2={v2.y} stroke={color} strokeWidth={axis ? 1.6 : 1} strokeOpacity={axis ? opacity * 1.8 : opacity} />);
    lines.push(<line key={`th${i}`} x1={h1.x} y1={h1.y} x2={h2.x} y2={h2.y} stroke={color} strokeWidth={axis ? 1.6 : 1} strokeOpacity={axis ? opacity * 1.8 : opacity} />);
  }
  return <g>{lines}</g>;
}

// Filled polygon from world-coordinate points.
export function WorldPolygon({ plane, points, fill, stroke, fillOpacity = 0.15, strokeWidth = 1.5, dashed = false }) {
  const pts = points.map(([x, y]) => { const p = plane.toCanvas(x, y); return `${p.x},${p.y}`; }).join(' ');
  return <polygon points={pts} fill={fill} fillOpacity={fillOpacity} stroke={stroke ?? fill} strokeWidth={strokeWidth} strokeDasharray={dashed ? '6 4' : undefined} />;
}

// A full-width faint line through the origin in direction `dir` (world).
export function LineThrough({ plane, dir, point = [0, 0], color = 'var(--color-neutral)', opacity = 0.5, dashed = true, width = 1.2 }) {
  const len = Math.hypot(dir[0], dir[1]);
  if (len < 1e-9) return null;
  const k = 60 / len;
  const p1 = plane.toCanvas(point[0] - dir[0] * k, point[1] - dir[1] * k);
  const p2 = plane.toCanvas(point[0] + dir[0] * k, point[1] + dir[1] * k);
  return <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={color} strokeOpacity={opacity} strokeWidth={width} strokeDasharray={dashed ? '5 5' : undefined} />;
}
