import { useState, useEffect } from 'react';
import {
  LessonFrame, LessonTopBar, StepCard, HintBar, PanelCard, MatrixInput, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, VectorArrow, DragHandle, TransformedGrid, WorldPolygon,
  useDragTargets, useGuidedSteps, useLessonStep,
} from '../../components/Lesson';
import { fmt, par, nearVec } from '../../utils/format';

const RED = 'var(--color-red)';
const GREEN = 'var(--color-emerald)';

const QUIZ = [
  {
    q: 'What is $\\det \\begin{pmatrix} 3 & 1 \\\\ 2 & 4 \\end{pmatrix}$?',
    options: ['$10$', '$14$', '$12$', '$5$'],
    answer: 0,
    why: '$ad - bc = 3 \\cdot 4 - 1 \\cdot 2 = 12 - 2 = 10$.',
  },
  {
    q: 'A matrix has determinant $0$. What does it do to the plane?',
    options: ['Rotates it', 'Squashes it onto a line (or a single point)', 'Flips it', 'Nothing'],
    answer: 1,
    why: 'Zero area means the columns lie on one line, so the whole plane is flattened onto that line.',
  },
  {
    q: 'A shape has area $2$. After a matrix with $\\det = -3$, what is its area?',
    options: ['$-6$', '$6$', '$5$', '$\\tfrac{2}{3}$'],
    answer: 1,
    why: 'Areas scale by $|\\det| = 3$, so $2 \\to 6$. The minus sign only says the plane was flipped.',
  },
];

export default function DeterminantsLesson() {
  const [u, setU] = useState([1, 0]); // column 1: where î lands
  const [v, setV] = useState([0, 1]); // column 2: where ĵ lands
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [svgRef, plane] = usePlane({ extent: 5, initialZoom: 1 });

  const [a, c] = u;
  const [b, d] = v;
  const det = a * d - b * c;
  const area = Math.abs(det);
  const M = [[a, b], [c, d]];
  const nonZero = (p) => p[0] !== 0 || p[1] !== 0;

  const stepDefs = [
    {
      title: 'Area of the unit square',
      concept: 'î and ĵ frame the unit square, with area 1. A matrix moves them to its two columns, and the square becomes a parallelogram. Drag the red and green tips.',
      action: 'Stretch the red arrow to (2, 0): the area doubles',
      check: (s) => nearVec(s.u, [2, 0]) && nearVec(s.v, [0, 1]),
    },
    {
      title: 'The determinant is an area factor',
      concept: `The area of that parallelogram is called the determinant. It tells you how much the matrix scales every area: each little square of the grid grows or shrinks by the same factor. Right now the area is ${fmt(area, 2)}.`,
      action: 'Make the area exactly 6',
      check: (s) => Math.abs(Math.abs(s.det) - 6) < 1e-9,
    },
    {
      title: 'The formula',
      concept: `For $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$ the determinant is $ad - bc$. Here: $${par(a)} \\cdot ${par(d)} - ${par(b)} \\cdot ${par(c)} = ${fmt(det, 2)}$.`,
      action: 'Make the determinant exactly 3 (type numbers or drag)',
      check: (s) => Math.abs(s.det - 3) < 1e-9,
    },
    {
      title: 'Zero area',
      concept: 'When the two arrows lie on one line, the parallelogram is flat and $\\det = 0$. The matrix squashes the whole plane onto that line, and nothing can undo it.',
      action: 'Make det = 0 without putting an arrow on the origin',
      check: (s) => Math.abs(s.det) < 1e-9 && nonZero(s.u) && nonZero(s.v),
    },
    {
      title: 'Negative area: a flip',
      concept: 'Drag the green arrow across the line of the red one. The shape turns red and the determinant goes negative: the plane has been flipped like a mirror, so turning from red to green is now clockwise.',
      action: 'Make the determinant negative',
      check: (s) => s.det < 0,
      flip: true,
    },
    {
      title: 'Explore',
      concept: 'Drag the columns or type numbers, and predict the determinant before you look. Then take the quiz.',
      flip: true,
    },
  ];

  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { u, v, det });
  const def = learnMode ? stepDefs[currentStep] : stepDefs[stepDefs.length - 1];

  const drag = useDragTargets({
    plane,
    targets: [{ id: 'u', at: u }, { id: 'v', at: v }],
    onDrag: (id, x, y) => (id === 'u' ? setU([x, y]) : setV([x, y])),
  });

  // Steps that would already be solved on arrival start from a fresh shape.
  useEffect(() => {
    if (!learnMode) return;
    if (currentStep === 0) { setU([1, 0]); setV([0, 1]); }
    if (currentStep === 1 || currentStep === 2) { setU([2, 0]); setV([0, 1]); }
    if (currentStep === 3 || currentStep === 4) { setU([2, 0]); setV([1, 2]); }
  }, [currentStep, learnMode]);

  const fill = Math.abs(det) < 1e-9 ? 'var(--color-neutral)' : det > 0 ? GREEN : RED;
  const centre = plane.toCanvas((a + b) / 2, (c + d) / 2);

  // Arc from u's direction to v's direction, showing the turning sense.
  const arc = (() => {
    if (!def.flip || !nonZero(u) || !nonZero(v)) return null;
    const a1 = Math.atan2(u[1], u[0]);
    let diff = Math.atan2(v[1], v[0]) - a1;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    if (Math.abs(diff) < 0.05) return null;
    const o = plane.toCanvas(0, 0);
    const r = plane.ppu * 0.7;
    const p1 = { x: o.x + r * Math.cos(a1), y: o.y - r * Math.sin(a1) };
    const p2 = { x: o.x + r * Math.cos(a1 + diff), y: o.y - r * Math.sin(a1 + diff) };
    const sweep = diff > 0 ? 0 : 1;
    const headA = a1 + diff;
    const tang = diff > 0 ? headA + Math.PI / 2 : headA - Math.PI / 2;
    const hx = Math.cos(tang), hy = -Math.sin(tang);
    return (
      <g>
        <path d={`M ${p1.x} ${p1.y} A ${r} ${r} 0 0 ${sweep} ${p2.x} ${p2.y}`} fill="none" stroke={fill} strokeWidth="2" />
        <polygon points={`${p2.x + hx * 8},${p2.y + hy * 8} ${p2.x - hy * 5},${p2.y + hx * 5} ${p2.x + hy * 5},${p2.y - hx * 5}`} fill={fill} />
      </g>
    );
  })();

  const resetAll = () => { setU([1, 0]); setV([0, 1]); plane.resetView(); };
  const meaning = Math.abs(det) < 1e-9 ? 'Flat: the plane is squashed onto a line'
    : `${Math.abs(area - 1) < 1e-9 ? 'Areas stay the same' : `Every area is multiplied by ${fmt(area, 2)}`}${det < 0 ? ', and the plane is flipped' : ''}`;

  return (
    <LessonFrame
      toolbar={<LessonTopBar plane={plane} learnMode={learnMode} onToggleLearn={() => setLearnMode(m => !m)} onReset={resetAll} />}
      step={learnMode && <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={['Drag the red and green tips', 'Or type numbers in the panel', 'Scroll to zoom']} />}
      panel={<>
        {(!learnMode || currentStep >= 1) && <PanelCard title="Determinant">
          <div className="text-center py-2 rounded-xl font-mono font-bold text-2xl"
            style={{ backgroundColor: `color-mix(in oklch, ${fill} 12%, transparent)`, color: fill }}>
            {fmt(det, 2)}
          </div>
          <p className="text-sm text-center mt-2" style={{ color: 'var(--color-neutral)' }}>{meaning}</p>
        </PanelCard>}
        <PanelCard title="Matrix (columns = arrows)">
          <MatrixInput matrix={M} onChange={(m) => { setU([m[0][0], m[1][0]]); setV([m[0][1], m[1][1]]); }} label="Matrix" />
        </PanelCard>
        {(!learnMode || currentStep >= 2) && <PanelCard title="ad − bc">
          <div className="text-sm font-mono text-center" style={{ color: 'var(--color-ink)' }}>
            <span style={{ color: RED }}>{par(a)}</span>·<span style={{ color: GREEN }}>{par(d)}</span>
            {' − '}
            <span style={{ color: GREEN }}>{par(b)}</span>·<span style={{ color: RED }}>{par(c)}</span>
            {' = '}<b style={{ color: fill }}>{fmt(det, 2)}</b>
          </div>
          <p className="text-sm mt-2" style={{ color: 'var(--color-neutral)' }}>
            a and c come from the red column, b and d from the green column.
          </p>
        </PanelCard>}
      </>}
    >
      <svg ref={svgRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', display: 'block', touchAction: 'none', cursor: drag.dragging ? 'grabbing' : 'default' }} {...drag.handlers}>
        <PlaneGrid plane={plane} />
        <TransformedGrid plane={plane} matrix={M} color={fill} opacity={0.2} />
        <PlaneAxes plane={plane} showOriginLabel={false} />
        <WorldPolygon plane={plane} points={[[0, 0], [1, 0], [1, 1], [0, 1]]} fill="none" stroke="var(--color-neutral)" dashed strokeWidth={1.2} />
        <WorldPolygon plane={plane} points={[[0, 0], u, [a + b, c + d], v]} fill={fill} fillOpacity={0.2} stroke={fill} strokeWidth={2} />
        {arc}
        {area > 1.2 && (
          <g>
            <rect x={centre.x - 48} y={centre.y - 12} width="96" height="24" rx="6" fill="var(--color-paper)" stroke={fill} strokeWidth="1.5" />
            <text x={centre.x} y={centre.y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={fill}>area {fmt(area, 2)}</text>
          </g>
        )}
        <VectorArrow plane={plane} to={u} color={RED} label="col 1" showCoords />
        <VectorArrow plane={plane} to={v} color={GREEN} label="col 2" showCoords />
        <DragHandle plane={plane} at={u} color={RED} active={drag.dragging === 'u'} />
        <DragHandle plane={plane} at={v} color={GREEN} active={drag.dragging === 'v'} />
      </svg>
    </LessonFrame>
  );
}
