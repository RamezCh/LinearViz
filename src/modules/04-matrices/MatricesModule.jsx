import { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
import {
  LessonFrame, LessonTopBar, StepCard, HintBar, PanelCard, MatrixInput, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, VectorArrow, DragHandle, TransformedGrid, WorldPolygon,
  useDragTargets, useGuidedSteps, useLessonStep, useAnimationClock, stage,
} from '../../components/Lesson';
import { Matrix } from '../../components/UI/Math';
import { fmt, par, mul2, apply2, tween2, I2, nearVec, nearMat } from '../../utils/format';

const RED = 'var(--color-red)';
const GREEN = 'var(--color-emerald)';
const PURPLE = 'var(--color-sum)';
const AMBER = 'var(--color-amber)';

// Columns are the two vectors from the Span module: (2, 1) and (-1, 1).
const M_START = [[2, -1], [1, 1]];
const V_START = [1, 2];
const ROW_TARGET = [2, 4]; // reached by v = (2, 2)

const PRESETS = {
  identity: { label: 'Identity', m: [[1, 0], [0, 1]] },
  rotate: { label: 'Rotate 90°', m: [[0, -1], [1, 0]] },
  stretch: { label: 'Stretch ×2', m: [[2, 0], [0, 1]] },
  shear: { label: 'Shear', m: [[1, 1], [0, 1]] },
};

const QUIZ = [
  {
    q: 'What is $\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix} \\begin{pmatrix} 1 \\\\ 1 \\end{pmatrix}$?',
    options: ['$(3, 7)$', '$(4, 6)$', '$(2, 6)$', '$(5, 5)$'],
    answer: 0,
    why: 'Row 1: $1 \\cdot 1 + 2 \\cdot 1 = 3$. Row 2: $3 \\cdot 1 + 4 \\cdot 1 = 7$.',
  },
  {
    q: 'What does the product $AB$ do to a vector?',
    options: ['Applies $A$, then $B$', 'Applies $B$, then $A$', 'Adds $A$ and $B$', 'Multiplies matching entries'],
    answer: 1,
    why: '$AB\\,x = A(Bx)$: $B$ acts first, then $A$.',
  },
  {
    q: 'Which of these is always true for $2 \\times 2$ matrices?',
    options: ['$AB = BA$', '$AI = A$', '$A + B = AB$', 'If $AB = 0$ then $A = 0$'],
    answer: 1,
    why: 'The identity changes nothing, so $AI = IA = A$. $AB$ and $BA$ are usually different.',
  },
];

function PresetRow({ onPick, active }) {
  return (
    <div className="flex flex-wrap gap-1 mt-2">
      {Object.entries(PRESETS).map(([key, p]) => (
        <button key={key} onClick={() => onPick(p.m)}
          className="px-2 py-1 text-xs font-semibold rounded-md"
          style={nearMat(active, p.m) ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' } : { backgroundColor: 'var(--color-paper)', color: 'var(--color-ink-2)', border: '1px solid var(--color-rule)' }}>
          {p.label}
        </button>
      ))}
    </div>
  );
}

export default function MatricesModule() {
  const [M, setM] = useState(M_START);
  const [v, setV] = useState(V_START);
  const [A, setA] = useState([[2, 0], [0, 1]]);
  const [B, setB] = useState([[1, 1], [0, 1]]);
  const [order, setOrder] = useState('AB');
  const [playing, setPlaying] = useState(false);
  const [playRun, setPlayRun] = useState(0);
  const [playedOrder, setPlayedOrder] = useState(null); // order used the last time Play was pressed
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);

  const [svgRef, plane] = usePlane({ extent: 5, initialZoom: 1 });
  const t = useAnimationClock(playing, 2600, playRun);

  const Mv = apply2(M, v);
  const first = order === 'AB' ? B : A;   // acts first
  const second = order === 'AB' ? A : B;  // acts second
  const product = mul2(second, first);
  const firstName = order === 'AB' ? 'B' : 'A';
  const secondName = order === 'AB' ? 'A' : 'B';

  const stepDefs = [
    {
      title: 'A matrix moves a vector',
      concept: `A matrix sends every vector $v$ to a new one, written $Mv$. The two numbers in $v$ say how many copies of column 1 (red) and column 2 (green) to lay tip to tail. Here $M v = ${par(v[0])}\\cdot(${fmt(M[0][0])}, ${fmt(M[1][0])}) + ${par(v[1])}\\cdot(${fmt(M[0][1])}, ${fmt(M[1][1])}) = (${fmt(Mv[0])}, ${fmt(Mv[1])})$.`,
      action: 'Drag v to (1, 1): Mv is then column 1 + column 2',
      check: (s) => nearVec(s.v, [1, 1]),
      mode: 'vector',
    },
    {
      title: 'Row times column',
      concept: 'On paper you compute each entry with a row: multiply the row by $v$ entry by entry and add. Row 1 gives the first number of $Mv$, row 2 the second.',
      action: 'Drag v until Mv lands on the amber ring at (2, 4)',
      check: (s) => nearVec(s.Mv, ROW_TARGET),
      mode: 'vector',
      target: true,
    },
    {
      title: 'Two moves in a row',
      concept: 'Now take two matrices. $A \\times B$ is one matrix that does both moves: first $B$, then $A$. Press Play to watch the two stages.',
      action: 'Press Play',
      check: (s) => s.playedOrder !== null,
      mode: 'compose',
    },
    {
      title: 'The columns of AB',
      concept: 'Column 1 of $AB$ is where î ends up: $B$ sends it somewhere, then $A$ moves that. So column 1 of $AB$ is $A$ times column 1 of $B$, and the same for column 2.',
      action: 'Set B to "Rotate 90°" and read the columns in the panel',
      check: (s) => nearMat(s.B, PRESETS.rotate.m),
      mode: 'compose',
    },
    {
      title: 'Order matters',
      concept: 'Switch the order. $B \\times A$ does $A$ first, then $B$, and usually ends somewhere different. That is why $AB \\neq BA$ in general.',
      action: 'Switch to B × A and press Play',
      check: (s) => s.playedOrder === 'BA',
      mode: 'compose',
    },
    {
      title: 'The identity',
      concept: 'The identity matrix $I = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}$ leaves every vector where it is. Multiplying by it changes nothing: $AI = IA = A$.',
      action: 'Set B to the identity and compare the product with A',
      check: (s) => nearMat(s.B, I2),
      mode: 'compose',
    },
    {
      title: 'Explore',
      concept: 'Try your own matrices and orders, and predict where î and ĵ land before you press Play. Then take the quiz.',
      mode: 'compose',
    },
  ];

  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { v, Mv, playedOrder, B });
  const def = learnMode ? stepDefs[currentStep] : stepDefs[stepDefs.length - 1];
  const vectorMode = def.mode === 'vector';

  useEffect(() => {
    setPlaying(false);
    if (!learnMode) return;
    setPlayedOrder(null);
    if (currentStep <= 1) { setM(M_START); setV(V_START); }
    if (currentStep >= 2 && currentStep <= 5) { setA(PRESETS.stretch.m); setB(PRESETS.shear.m); setOrder('AB'); }
  }, [currentStep, learnMode]);
  useEffect(() => {
    if (playing && t >= 1) {
      const done = setTimeout(() => setPlaying(false), 900);
      return () => clearTimeout(done);
    }
  }, [playing, t]);

  const play = () => { setPlayedOrder(order); setPlaying(true); setPlayRun(r => r + 1); };

  // Matrix shown on the canvas in compose mode: I -> first -> product while playing.
  const s1 = stage(t, 0.05, 0.45);
  const s2 = stage(t, 0.55, 0.95);
  const shown = playing ? (s2 > 0 ? tween2(first, product, s2) : tween2(I2, first, s1)) : product;
  const phase = playing ? (s2 > 0 ? 2 : 1) : 0;

  const drag = useDragTargets({
    plane,
    targets: [{ id: 'v', at: v, disabled: !vectorMode }],
    onDrag: (_id, x, y) => setV([x, y]),
  });

  const resetAll = () => {
    setM(M_START); setV(V_START); setA([[2, 0], [0, 1]]); setB([[1, 1], [0, 1]]); setOrder('AB');
    plane.resetView();
  };

  const xc1 = [v[0] * M[0][0], v[0] * M[1][0]];
  const colPanel = (P, name, color) => (
    <div className="text-sm font-mono" style={{ color: 'var(--color-ink)' }}>
      <span style={{ color }}>{name}</span> = {secondName}·({fmt(first[0][name === 'column 1' ? 0 : 1])}, {fmt(first[1][name === 'column 1' ? 0 : 1])}) = ({fmt(P[0])}, {fmt(P[1])})
    </div>
  );

  return (
    <LessonFrame
      toolbar={<LessonTopBar plane={plane} learnMode={learnMode} onToggleLearn={() => setLearnMode(m => !m)} onReset={resetAll} />}
      step={learnMode && <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={vectorMode ? ['Drag the tip of v', 'Scroll to zoom', 'Alt+drag to move the view'] : ['Edit A and B in the panel', 'Press Play to watch both moves', 'Scroll to zoom']} />}
      panel={vectorMode ? <>
        <PanelCard title="Matrix M">
          <MatrixInput matrix={M} onChange={setM} label="M" />
        </PanelCard>
        <PanelCard title="Row times column">
          <div className="text-sm font-mono space-y-1.5" style={{ color: 'var(--color-ink)' }}>
            <div className="p-1.5 rounded-md" style={{ backgroundColor: 'color-mix(in oklch, var(--color-amber) 14%, transparent)' }}>
              row 1: {par(M[0][0])}·{par(v[0])} + {par(M[0][1])}·{par(v[1])} = <b>{fmt(Mv[0])}</b>
            </div>
            <div className="p-1.5 rounded-md" style={{ backgroundColor: 'color-mix(in oklch, var(--color-sum) 14%, transparent)' }}>
              row 2: {par(M[1][0])}·{par(v[0])} + {par(M[1][1])}·{par(v[1])} = <b>{fmt(Mv[1])}</b>
            </div>
          </div>
          <div className="text-center mt-2 text-sm font-mono font-semibold" style={{ color: PURPLE }}>Mv = ({fmt(Mv[0])}, {fmt(Mv[1])})</div>
        </PanelCard>
        <PanelCard title="Column view">
          <div className="text-sm font-mono" style={{ color: 'var(--color-ink)' }}>
            {par(v[0])}·<span style={{ color: RED }}>({fmt(M[0][0])}, {fmt(M[1][0])})</span> + {par(v[1])}·<span style={{ color: GREEN }}>({fmt(M[0][1])}, {fmt(M[1][1])})</span>
          </div>
          <p className="text-sm mt-1.5" style={{ color: 'var(--color-neutral)' }}>Same answer as the rows, seen as a walk along the columns.</p>
        </PanelCard>
      </> : <>
        <PanelCard title="Order">
          <div className="flex rounded-lg p-0.5" style={{ backgroundColor: 'var(--color-paper)' }}>
            {['AB', 'BA'].map(o => (
              <button key={o} onClick={() => { setOrder(o); setPlaying(false); }} aria-pressed={order === o}
                className="flex-1 px-2 py-1 text-xs font-bold rounded-md"
                style={order === o ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' } : { color: 'var(--color-neutral)' }}>
                {o[0]} × {o[1]}
              </button>
            ))}
          </div>
          <button onClick={play} className="w-full mt-2 px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
            style={{ backgroundColor: PURPLE, color: 'var(--color-paper)' }}>
            <Play className="w-3.5 h-3.5" /> Play: {firstName} first, then {secondName}
          </button>
          <div className="flex justify-center gap-2 mt-2 text-xs font-semibold">
            <span className="px-2 py-0.5 rounded-full" style={{ backgroundColor: phase === 1 ? AMBER : 'var(--color-paper)', color: phase === 1 ? 'var(--color-paper)' : 'var(--color-neutral)' }}>1. {firstName}</span>
            <span className="px-2 py-0.5 rounded-full" style={{ backgroundColor: phase === 2 ? AMBER : 'var(--color-paper)', color: phase === 2 ? 'var(--color-paper)' : 'var(--color-neutral)' }}>2. {secondName}</span>
          </div>
        </PanelCard>
        <PanelCard title={`Product ${order[0]} × ${order[1]}`}>
          <div className="flex justify-center"><Matrix matrix={product} name={`${order[0]}${order[1]}`} /></div>
          <div className="mt-2 space-y-1">
            {colPanel([product[0][0], product[1][0]], 'column 1', RED)}
            {colPanel([product[0][1], product[1][1]], 'column 2', GREEN)}
          </div>
        </PanelCard>
        <PanelCard title="Matrix A">
          <MatrixInput matrix={A} onChange={setA} label="A" />
          <PresetRow onPick={setA} active={A} />
        </PanelCard>
        <PanelCard title="Matrix B">
          <MatrixInput matrix={B} onChange={setB} label="B" />
          <PresetRow onPick={setB} active={B} />
        </PanelCard>
      </>}
    >
      <svg ref={svgRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', display: 'block', touchAction: 'none', cursor: drag.dragging ? 'grabbing' : 'default' }} {...drag.handlers}>
        <PlaneGrid plane={plane} />
        {vectorMode ? (
          <g>
            <TransformedGrid plane={plane} matrix={M} opacity={0.25} />
            <PlaneAxes plane={plane} showOriginLabel={false} />
            {def.target && (() => {
              const p = plane.toCanvas(ROW_TARGET[0], ROW_TARGET[1]);
              const hit = nearVec(Mv, ROW_TARGET);
              return <circle cx={p.x} cy={p.y} r={hit ? 11 : 9} fill={hit ? AMBER : 'none'} fillOpacity={0.35} stroke={AMBER} strokeWidth={3} />;
            })()}
            <VectorArrow plane={plane} to={[M[0][0], M[1][0]]} color={RED} width={2} label="col 1" />
            <VectorArrow plane={plane} to={[M[0][1], M[1][1]]} color={GREEN} width={2} label="col 2" />
            <VectorArrow plane={plane} to={xc1} color={RED} width={2.5} dashed />
            <VectorArrow plane={plane} from={xc1} to={Mv} color={GREEN} width={2.5} dashed />
            <VectorArrow plane={plane} to={v} color="var(--color-neutral)" label="v" showCoords />
            <VectorArrow plane={plane} to={Mv} color={PURPLE} width={4} label="Mv" showCoords />
            <DragHandle plane={plane} at={v} color="var(--color-neutral)" active={drag.dragging === 'v'} />
          </g>
        ) : (
          <g>
            <TransformedGrid plane={plane} matrix={shown} opacity={0.3} />
            <PlaneAxes plane={plane} showOriginLabel={false} />
            <WorldPolygon plane={plane} points={[[0, 0], [shown[0][0], shown[1][0]], [shown[0][0] + shown[0][1], shown[1][0] + shown[1][1]], [shown[0][1], shown[1][1]]]} fill={PURPLE} fillOpacity={0.12} />
            <VectorArrow plane={plane} to={[shown[0][0], shown[1][0]]} color={RED} label="î" />
            <VectorArrow plane={plane} to={[shown[0][1], shown[1][1]]} color={GREEN} label="ĵ" />
          </g>
        )}
      </svg>
    </LessonFrame>
  );
}
