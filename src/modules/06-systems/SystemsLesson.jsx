import { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
import {
  LessonFrame, LessonTopBar, StepCard, HintBar, PanelCard, NumberField, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, VectorArrow, DragHandle, TransformedGrid, LineThrough,
  useDragTargets, useGuidedSteps, useLessonStep, useAnimationClock, stage,
} from '../../components/Lesson';
import { Matrix } from '../../components/UI/Math';
import { fmt, tween2, I2, nearVec } from '../../utils/format';

const RED = 'var(--color-red)';
const GREEN = 'var(--color-emerald)';
const BLUE = 'var(--color-accent-2)';
const AMBER = 'var(--color-amber)';
const PURPLE = 'var(--color-sum)';

const EQ1 = { a: 1, b: 1, c: 3 };   // x + y = 3
const EQ2 = { a: 2, b: -1, c: 0 };  // 2x - y = 0   -> solution (1, 2)
const PRESETS = {
  crossing: { label: 'Crossing', e1: EQ1, e2: EQ2 },
  parallel: { label: 'Parallel', e1: EQ1, e2: { a: 2, b: 2, c: 2 } },
  same: { label: 'Same line', e1: EQ1, e2: { a: 2, b: 2, c: 6 } },
};

const satisfies = (e, p) => Math.abs(e.a * p[0] + e.b * p[1] - e.c) < 1e-9;
const lerpEq = (e, f, t) => ({ a: e.a + (f.a - e.a) * t, b: e.b + (f.b - e.b) * t, c: e.c + (f.c - e.c) * t });

// "2x − y = 0" with proper signs, skipping zero terms.
function eqText(e) {
  const term = (k, name, first) => {
    if (Math.abs(k) < 1e-9) return '';
    const sign = k < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + ');
    const mag = Math.abs(Math.abs(k) - 1) < 1e-9 ? '' : fmt(Math.abs(k), 2);
    return `${sign}${mag}${name}`;
  };
  const x = term(e.a, 'x', true);
  const y = term(e.b, 'y', !x);
  return `${x}${y}${x || y ? '' : '0'} = ${fmt(e.c, 2)}`;
}

function EqLine({ plane, e, color }) {
  const n = e.a * e.a + e.b * e.b;
  if (n < 1e-12) return null;
  return <LineThrough plane={plane} dir={[-e.b, e.a]} point={[(e.a * e.c) / n, (e.b * e.c) / n]} color={color} opacity={0.9} dashed={false} width={2.5} />;
}

function EqEditor({ e, onChange, color, name }) {
  const field = (key) => (
    <NumberField value={e[key]} onChange={(v) => onChange({ ...e, [key]: v })} min={-9} max={9} width="3rem" color={color} ariaLabel={`${name} ${key}`} />
  );
  return (
    <div className="flex flex-nowrap items-center gap-1 text-sm font-mono whitespace-nowrap" style={{ color: 'var(--color-ink)' }}>
      {field('a')}<span>x +</span>{field('b')}<span>y =</span>{field('c')}
    </div>
  );
}

const QUIZ = [
  {
    q: 'Two lines are parallel and not the same line. How many solutions does the system have?',
    options: ['One', 'None', 'Infinitely many', 'Two'],
    answer: 1,
    why: 'Parallel lines never meet, so no point is on both.',
  },
  {
    q: 'Solve $x + y = 4$ and $x - y = 2$.',
    options: ['$x = 3,\\ y = 1$', '$x = 1,\\ y = 3$', '$x = 2,\\ y = 2$', '$x = 4,\\ y = 0$'],
    answer: 0,
    why: 'Add the equations: $2x = 6$, so $x = 3$, and then $y = 1$.',
  },
  {
    q: 'When does a matrix $A$ have no inverse?',
    options: ['When $\\det A = 0$', 'When $A$ has a negative entry', 'When $\\det A = 1$', 'Every matrix has an inverse'],
    answer: 0,
    why: '$\\det A = 0$ means $A$ squashes the plane flat. Information is lost, so nothing can undo it.',
  },
];

export default function SystemsLesson() {
  const [e1, setE1] = useState(EQ1);
  const [e2, setE2] = useState(EQ2);
  const [P, setP] = useState([3, -1]);
  const [elimRun, setElimRun] = useState(0);
  const [eliminated, setEliminated] = useState(false);
  const [playRun, setPlayRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [svgRef, plane] = usePlane({ extent: 5, initialZoom: 1 });

  const elimT = useAnimationClock(eliminated, 1400, elimRun);
  const playT = useAnimationClock(playing, 2800, playRun);

  const A = [[e1.a, e1.b], [e2.a, e2.b]];
  const det = e1.a * e2.b - e1.b * e2.a;
  const sol = Math.abs(det) > 1e-9 ? [(e1.c * e2.b - e2.c * e1.b) / det, (e1.a * e2.c - e2.a * e1.c) / det] : null;
  const sameLine = Math.abs(det) < 1e-9 && Math.abs(e1.a * e2.c - e2.a * e1.c) < 1e-9 && Math.abs(e1.b * e2.c - e2.b * e1.c) < 1e-9;
  const Ainv = sol ? [[e2.b / det, -e1.b / det], [-e2.a / det, e1.a / det]] : null;

  // Elimination target: equation 2 minus m × equation 1 (removes x).
  const m = Math.abs(e1.a) > 1e-9 ? e2.a / e1.a : 0;
  const e2Elim = { a: e2.a - m * e1.a, b: e2.b - m * e1.b, c: e2.c - m * e1.c };
  const e2Shown = eliminated ? lerpEq(e2, e2Elim, stage(elimT, 0, 1)) : e2;

  const stepDefs = [
    {
      title: 'One equation, one line',
      concept: `$${eqText(e1)}$ is true for many points, like $(3, 0)$, $(1, 2)$ and $(0, 3)$. Together they form a line. Drag the point: it turns green when the equation is true.`,
      action: 'Drag the point onto the line',
      check: (s) => satisfies(s.e1, s.P),
      mode: 'lines', one: true,
    },
    {
      title: 'Two lines, one point',
      concept: 'A second equation is a second line. A point that makes both equations true must lie on both lines, so the solution is where they cross.',
      action: 'Drag the point to where both equations are true',
      check: (s) => satisfies(s.e1, s.P) && satisfies(s.e2, s.P),
      mode: 'lines',
    },
    {
      title: 'Elimination',
      concept: `Subtracting a multiple of one equation from the other keeps the solution, but can remove a variable. Equation 2 minus ${fmt(m, 2)} × equation 1 has no $x$, so its line turns flat and you can read off $y$. Put that $y$ into equation 1 to get $x$.`,
      action: 'Press "Eliminate x"',
      check: (s) => s.eliminated,
      mode: 'lines', elim: true,
    },
    {
      title: 'No solution or infinitely many',
      concept: 'If the two lines are parallel they never meet: no solution. If they are the same line, every point on it works: infinitely many solutions.',
      action: 'Make the lines parallel (use a preset or type numbers)',
      check: (s) => Math.abs(s.det) < 1e-9 && !s.sameLine,
      mode: 'lines', edit: true,
    },
    {
      title: 'The column picture',
      concept: 'The same two equations can be written as one: $A\\mathbf{x} = \\mathbf{b}$, where bold $\\mathbf{x}$ holds both unknowns $(x, y)$. The numbers in front of $x$ form column 1, those in front of $y$ form column 2. Solving means finding how many of each add up to $\\mathbf{b}$, the recipe question from module 2.',
      action: 'Drag b (amber) and watch the recipe (x, y) change',
      check: (s) => !nearVec(s.bVec, [EQ1.c, EQ2.c]),
      mode: 'columns',
    },
    {
      title: 'The inverse undoes A',
      concept: '$A^{-1}$ moves everything back, so $A^{-1}A = I$. Press Play: the grid goes through $A$ and back again. Applying $A^{-1}$ to $\\mathbf{b}$ gives the solution directly: $\\mathbf{x} = A^{-1}\\mathbf{b}$.',
      action: 'Press Play',
      check: (s) => s.played,
      mode: 'inverse',
    },
    {
      title: 'Explore',
      concept: 'Type your own equations and drag the point. Can you predict whether the lines cross before you look? Then take the quiz.',
      mode: 'lines', edit: true,
    },
  ];

  const bVec = [e1.c, e2.c];
  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { e1, e2, P, eliminated, det, sameLine, bVec, played });
  const def = learnMode ? stepDefs[currentStep] : stepDefs[stepDefs.length - 1];

  // Entering a step: put the equations back where the step expects them.
  useEffect(() => {
    if (!learnMode) return;
    setEliminated(false);
    setPlaying(false);
    setPlayed(false);
    if (currentStep <= 1) setP([3, -1]);
    if (currentStep !== 6) { setE1(EQ1); setE2(EQ2); }
  }, [currentStep, learnMode]);

  useEffect(() => {
    if (playing && playT >= 1) {
      const done = setTimeout(() => setPlaying(false), 800);
      return () => clearTimeout(done);
    }
  }, [playing, playT]);

  const drag = useDragTargets({
    plane,
    targets: [
      { id: 'P', at: P, disabled: def.mode !== 'lines' },
      { id: 'b', at: bVec, disabled: def.mode !== 'columns' },
    ],
    onDrag: (id, x, y) => {
      if (id === 'P') setP([x, y]);
      else { setE1(e => ({ ...e, c: x })); setE2(e => ({ ...e, c: y })); }
    },
  });

  const resetAll = () => { setE1(EQ1); setE2(EQ2); setP([3, -1]); setEliminated(false); plane.resetView(); };
  const onLine1 = satisfies(e1, P);
  const onLine2 = satisfies(e2, P);
  const pColor = def.one ? (onLine1 ? GREEN : 'var(--color-neutral)') : (onLine1 && onLine2 ? GREEN : onLine1 || onLine2 ? AMBER : 'var(--color-neutral)');

  // Inverse animation: I -> A -> I.
  const s1 = stage(playT, 0.05, 0.45);
  const s2 = stage(playT, 0.55, 0.95);
  const gridM = playing && Ainv ? (s2 > 0 ? tween2(A, I2, s2) : tween2(I2, A, s1)) : I2;

  // While the learner is still looking for the crossing point, do not give it away.
  const found = onLine1 && onLine2;
  const showSolution = currentStep !== 1 || !learnMode || found;
  const noLine = [e1, e2].some(e => e.a === 0 && e.b === 0);
  // Reading off the solution once x is gone from equation 2.
  const readOff = def.elim && eliminated && elimT >= 1 && sol && Math.abs(m) > 1e-9;

  const status = noLine ? 'An equation without x and y is not a line' : !showSolution ? 'Solution: where do they cross?' : sol ? `One solution: (${fmt(sol[0], 2)}, ${fmt(sol[1], 2)})` : sameLine ? 'Same line: infinitely many solutions' : 'Parallel: no solution';

  return (
    <LessonFrame
      toolbar={<LessonTopBar plane={plane} learnMode={learnMode} onToggleLearn={() => setLearnMode(v => !v)} onReset={resetAll} />}
      step={learnMode && <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={def.mode === 'columns' ? ['Drag b (amber)', 'Scroll to zoom'] : def.mode === 'inverse' ? ['Press Play', 'Scroll to zoom'] : ['Drag the point', ...(def.edit ? ['Type numbers in the panel'] : []), 'Scroll to zoom']} />}
      panel={<>
        {def.mode !== 'inverse' && <PanelCard title="Equations">
          <div className="space-y-1.5 text-sm font-mono">
            <div style={{ color: RED }}>① {eqText(e1)}</div>
            {!def.one && <div style={{ color: BLUE }}>② {eqText(e2Shown)}</div>}
          </div>
          {def.edit && (
            <div className="mt-3 space-y-2">
              <EqEditor e={e1} onChange={setE1} color={RED} name="Equation 1" />
              <EqEditor e={e2} onChange={setE2} color={BLUE} name="Equation 2" />
              <div className="flex flex-wrap gap-1">
                {Object.entries(PRESETS).map(([k, p]) => (
                  <button key={k} onClick={() => { setE1(p.e1); setE2(p.e2); }}
                    className="px-2 py-1 text-xs font-semibold rounded-md"
                    style={{ backgroundColor: 'var(--color-paper)', color: 'var(--color-ink-2)', border: '1px solid var(--color-rule)' }}>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {def.elim && (
            <button onClick={() => { setEliminated(true); setElimRun(r => r + 1); }}
              className="w-full mt-3 px-3 py-2 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: BLUE, color: 'var(--color-paper)' }}>
              Eliminate x: ② − {fmt(m, 2)} × ①
            </button>
          )}
          {!def.one && <p className="text-sm mt-2 font-semibold" style={{ color: !showSolution ? 'var(--color-neutral)' : sol ? GREEN : RED }}>{status}</p>}
          {readOff && (
            <div className="text-sm font-mono mt-2 pt-2 border-t space-y-0.5" style={{ color: 'var(--color-ink)', borderColor: 'var(--color-rule)' }}>
              <div><span style={{ color: BLUE }}>②</span> gives y = {fmt(sol[1], 2)}</div>
              <div><span style={{ color: RED }}>①</span> then gives x = {fmt(sol[0], 2)}</div>
            </div>
          )}
        </PanelCard>}

        {def.mode === 'lines' && (
          <PanelCard title="The point">
            <div className="text-sm font-mono" style={{ color: pColor }}>({fmt(P[0])}, {fmt(P[1])})</div>
            <div className="text-xs mt-1 space-y-0.5" style={{ color: 'var(--color-neutral)' }}>
              <div>① {onLine1 ? '✓ true' : '✗ not true'}</div>
              {!def.one && <div>② {onLine2 ? '✓ true' : '✗ not true'}</div>}
            </div>
          </PanelCard>
        )}

        {(def.mode === 'columns' || def.mode === 'inverse') && (
          <PanelCard title="Matrix form">
            <div className="flex justify-center"><Matrix matrix={A} name="A" /></div>
            <div className="text-sm font-mono text-center mt-2" style={{ color: 'var(--color-ink)' }}>
              <b style={{ color: AMBER }}>b</b> = ({fmt(bVec[0], 2)}, {fmt(bVec[1], 2)})
            </div>
            {sol ? (
              <div className="text-sm font-mono text-center mt-1" style={{ color: 'var(--color-ink)' }}>
                {fmt(sol[0], 2)}·<span style={{ color: RED }}>column 1</span> {sol[1] < 0 ? '−' : '+'} {fmt(Math.abs(sol[1]), 2)}·<span style={{ color: GREEN }}>column 2</span> = <b style={{ color: AMBER }}>b</b>
              </div>
            ) : <p className="text-sm mt-1" style={{ color: RED }}>The columns are on one line: some b cannot be reached.</p>}
          </PanelCard>
        )}

        {def.mode === 'inverse' && (
          <PanelCard title="The inverse">
            {Ainv ? (
              <>
                <div className="flex justify-center"><Matrix matrix={Ainv} name="A^{-1}" /></div>
                <p className="text-sm mt-2" style={{ color: 'var(--color-neutral)' }}>
                  For 2×2: swap a and d, flip the signs of b and c, divide by det = {fmt(det, 2)}.
                </p>
                <div className="text-sm font-mono text-center mt-2 font-semibold" style={{ color: PURPLE }}>
                  x = A⁻¹b = ({fmt(sol[0], 2)}, {fmt(sol[1], 2)})
                </div>
              </>
            ) : <p className="text-sm" style={{ color: RED }}>det = 0, so A has no inverse.</p>}
            <button onClick={() => { setPlayed(true); setPlaying(true); setPlayRun(r => r + 1); }} disabled={!Ainv}
              className="w-full mt-3 px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
              style={{ backgroundColor: PURPLE, color: 'var(--color-paper)', opacity: Ainv ? 1 : 0.5 }}>
              <Play className="w-3.5 h-3.5" /> Play: A, then A⁻¹
            </button>
          </PanelCard>
        )}
      </>}
    >
      <svg ref={svgRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', display: 'block', touchAction: 'none', cursor: drag.dragging ? 'grabbing' : 'default' }} {...drag.handlers}>
        <PlaneGrid plane={plane} />
        {def.mode === 'inverse' && <TransformedGrid plane={plane} matrix={gridM} color={PURPLE} opacity={0.35} />}
        <PlaneAxes plane={plane} showOriginLabel={false} />

        {def.mode === 'lines' && (
          <g>
            <EqLine plane={plane} e={e1} color={RED} />
            {!def.one && <EqLine plane={plane} e={e2Shown} color={BLUE} />}
            {!def.one && sol && showSolution && (() => {
              const s = plane.toCanvas(sol[0], sol[1]);
              return <circle cx={s.x} cy={s.y} r={5} fill="none" stroke="var(--color-neutral)" strokeWidth={1.5} strokeDasharray="3 2" />;
            })()}
            {(() => {
              const s = plane.toCanvas(P[0], P[1]);
              return (
                <g>
                  <circle cx={s.x} cy={s.y} r={drag.dragging === 'P' ? 10 : 8} fill={pColor} stroke="var(--color-paper)" strokeWidth={2} />
                  <text x={s.x + 12} y={s.y - 10} fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={pColor}>({fmt(P[0])}, {fmt(P[1])})</text>
                </g>
              );
            })()}
          </g>
        )}

        {def.mode === 'columns' && (
          <g>
            <VectorArrow plane={plane} to={[A[0][0], A[1][0]]} color={RED} label="col 1" />
            <VectorArrow plane={plane} to={[A[0][1], A[1][1]]} color={GREEN} label="col 2" />
            {sol && (
              <g>
                <VectorArrow plane={plane} to={[sol[0] * A[0][0], sol[0] * A[1][0]]} color={RED} width={2} dashed />
                <VectorArrow plane={plane} from={[sol[0] * A[0][0], sol[0] * A[1][0]]} to={bVec} color={GREEN} width={2} dashed />
              </g>
            )}
            <VectorArrow plane={plane} to={bVec} color={AMBER} width={4} label="b" showCoords />
            <DragHandle plane={plane} at={bVec} color={AMBER} active={drag.dragging === 'b'} />
          </g>
        )}

        {def.mode === 'inverse' && (
          <g>
            <VectorArrow plane={plane} to={[gridM[0][0], gridM[1][0]]} color={RED} label="î" />
            <VectorArrow plane={plane} to={[gridM[0][1], gridM[1][1]]} color={GREEN} label="ĵ" />
          </g>
        )}
      </svg>
    </LessonFrame>
  );
}
