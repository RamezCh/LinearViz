// Unit grid lines covering the visible area.
export function PlaneGrid({ plane }) {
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
}

// Axes, origin marker and x / y labels.
export function PlaneAxes({ plane, showOriginLabel = true }) {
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
        <text x={origin.x + 16} y={origin.y + 20} fill="oklch(52% 0.10 155)" fontSize="10" fontWeight="600"
          fontFamily="var(--font-mono)" dominantBaseline="auto">
          (0, 0)
        </text>
      )}
    </g>
  );
}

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
