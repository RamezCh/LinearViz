import { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
import {
  LessonFrame, LessonTopBar, StepCard, QuickTip, ToggleChip, PanelCard, HintBar, CanvasCard, Slider, MatrixInput, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, VectorArrow, DragHandle, TransformedGrid, WorldPolygon,
  useDragTargets, useGuidedSteps, useLessonStep, useAnimationClock, stage,
} from '../../components/Lesson';
import { Matrix } from '../../components/UI/Math';
import { fmt, det2, mul2, tween2, I2, near, nearMat } from '../../utils/format';

const RED = 'var(--color-red)';
const GREEN = 'var(--color-emerald)';
const PURPLE = 'var(--color-sum)';
const AMBER = 'var(--color-amber)';

const turn = (deg) => {
  const r = (deg * Math.PI) / 180;
  const clean = (x) => (Math.abs(x) < 1e-12 ? 0 : x);
  return [[clean(Math.cos(r)), clean(-Math.sin(r))], [clean(Math.sin(r)), clean(Math.cos(r))]];
};
const PRESETS = [
  { key: 'identity', label: 'Start', title: 'Back to the start: nothing moves' },
  { key: 'rotate', label: 'Rotate', title: 'Turn the plane' },
  { key: 'stretch', label: 'Stretch', title: 'Stretch sideways or upwards' },
  { key: 'shear', label: 'Shear', title: 'Slide the top sideways' },
  { key: 'flipX', label: 'Flip ↔', title: 'Mirror left and right' },
  { key: 'flipY', label: 'Flip ↕', title: 'Mirror top and bottom' },
  { key: 'flipD', label: 'Flip ⤢', title: 'Mirror across the diagonal: î and ĵ swap places' },
];
const LABEL = Object.fromEntries(PRESETS.map(p => [p.key, p.label]));
const B_PRESETS = [['Rotate 45°', turn(45)], ['Stretch', [[2, 0], [0, 1]]], ['Shear', [[1, 1], [0, 1]]], ['Flip ↔', [[-1, 0], [0, 1]]]];

const QUIZ = [
  {
    q: 'A matrix sends $\\hat{\\imath}$ to $(2, 0)$ and $\\hat{\\jmath}$ to $(1, 3)$. Which matrix is it?',
    options: ['$\\begin{pmatrix} 2 & 1 \\\\ 0 & 3 \\end{pmatrix}$', '$\\begin{pmatrix} 2 & 0 \\\\ 1 & 3 \\end{pmatrix}$', '$\\begin{pmatrix} 1 & 2 \\\\ 3 & 0 \\end{pmatrix}$', '$\\begin{pmatrix} 2 & 3 \\\\ 0 & 1 \\end{pmatrix}$'],
    answer: 0,
    why: 'The columns are where $\\hat{\\imath}$ and $\\hat{\\jmath}$ land: first column $(2, 0)$, second column $(1, 3)$.',
  },
  {
    q: 'What does a rotation do to areas?',
    options: ['Doubles them', 'Keeps them the same', 'Makes them zero', 'Makes them negative'],
    answer: 1,
    why: 'A rotation spins the plane without stretching it, so every area stays the same.',
  },
  {
    q: 'In $A \\times B$, which transformation happens first?',
    options: ['$A$', '$B$', 'Both at once', 'It depends on the numbers'],
    answer: 1,
    why: '$AB\\,x = A(Bx)$: $B$ acts on $x$ first, then $A$.',
  },
];

// A plain-language name for what the matrix does.
function describe(M) {
  const [[a, b], [c, d]] = M;
  const D = det2(M);
  if (nearMat(M, I2)) return 'Nothing moved yet';
  if (near(D, 0)) return 'Squashed flat';
  if (near(a, d) && near(b, -c) && near(D, 1)) {
    const deg = Math.round((Math.atan2(c, a) * 180) / Math.PI);
    return `Rotation by ${(deg + 360) % 360}°`;
  }
  if (near(a, -d) && near(b, c) && near(D, -1)) return 'Mirror flip';
  if (near(b, 0) && near(c, 0)) return D < 0 ? 'Stretch with a flip' : 'Stretch';
  if (near(a, 1) && near(d, 1) && (near(b, 0) || near(c, 0))) return 'Shear';
  return D < 0 ? 'A mix of moves, with a flip' : 'A mix of moves';
}

export default function TransformationsModule() {
  const [M, setM] = useState(I2);
  const [from, setFrom] = useState(I2);        // where the running preset animation started
  const [moving, setMoving] = useState(false);
  const [moveRun, setMoveRun] = useState(0);
  const [preset, setPreset] = useState('identity');
  const [angle, setAngle] = useState(45);
  const [sx, setSx] = useState(2);
  const [sy, setSy] = useState(1);
  const [k, setK] = useState(0.5);
  const [B, setB] = useState(turn(45));
  const [order, setOrder] = useState('AB');
  const [compose, setCompose] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [playRun, setPlayRun] = useState(0);
  const [playedOrder, setPlayedOrder] = useState(null);
  const [tipVisible, setTipVisible] = useState(true);
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [svgRef, plane] = usePlane({ extent: 3.6, initialZoom: 1 });

  const moveT = useAnimationClock(moving, 700, moveRun);
  const playT = useAnimationClock(playing, 2800, playRun);

  const first = order === 'AB' ? B : M;   // acts first
  const second = order === 'AB' ? M : B;
  const product = mul2(second, first);
  const names = order === 'AB' ? ['B', 'A'] : ['A', 'B']; // [first, second]

  const matrixFor = (key, o = {}) => ({
    identity: I2, rotate: turn(o.angle ?? angle), stretch: [[o.sx ?? sx, 0], [0, o.sy ?? sy]], shear: [[1, o.k ?? k], [0, 1]],
    flipX: [[-1, 0], [0, 1]], flipY: [[1, 0], [0, -1]], flipD: [[0, 1], [1, 0]],
  }[key]);
  const applyPreset = (key) => {
    setPreset(key); setFrom(shown); setM(matrixFor(key)); setPlaying(false); setMoving(true); setMoveRun(r => r + 1);
  };
  const setDirect = (m, key = 'custom') => { setMoving(false); setPlaying(false); setPreset(key); setM(m); };

  const area = Math.abs(det2(M));
  const stepDefs = [
    {
      title: 'Moving the whole plane',
      concept: 'A transformation moves every point of the plane at once. The grid lines stay straight and evenly spaced, and the origin never moves.',
      action: 'Click Rotate, Stretch or Shear and watch the grid move',
      check: (s) => !nearMat(s.M, I2),
      tip: { text: 'The faint grid shows where everything started.', presets: ['rotate', 'stretch', 'shear'] },
      setup: () => setDirect(I2, 'identity'),
    },
    {
      title: 'Follow î and ĵ',
      concept: 'You only need to watch two arrows. The red one, î, starts at $(1, 0)$. The green one, ĵ, starts at $(0, 1)$. Wherever they land, the whole grid follows.',
      action: 'Drag the tip of î until it points straight up',
      check: (s) => near(s.M[0][0], 0) && s.M[1][0] > 0,
      setup: () => setDirect(I2, 'identity'),
    },
    {
      title: 'The matrix: where î and ĵ land',
      concept: `A matrix is just those two landing spots, written side by side as columns. Now î lands at $(${fmt(M[0][0], 2)}, ${fmt(M[1][0], 2)})$, the red column, and ĵ lands at $(${fmt(M[0][1], 2)}, ${fmt(M[1][1], 2)})$, the green column.`,
      action: 'Send î to (2, 0) and ĵ to (1, 1), by typing or dragging',
      check: (s) => nearMat(s.M, [[2, 1], [0, 1]]),
      tip: { text: 'î goes in the red column: a = 2, c = 0. ĵ goes in the green column: b = 1, d = 1.' },
      setup: () => setDirect(I2, 'identity'),
    },
    {
      title: 'Rotation: turning without stretching',
      concept: 'A rotation turns î and ĵ by the same angle. The square turns too, but keeps its size.',
      action: 'Rotate by exactly 90°',
      check: (s) => nearMat(s.M, turn(90)),
      tip: { text: 'Click Rotate, then use the angle slider on the canvas.', presets: ['rotate'] },
      setup: () => { setDirect(I2, 'identity'); setAngle(45); },
    },
    {
      title: 'Stretching',
      concept: 'A stretch scales sideways by one number and upwards by another. A negative number flips that direction.',
      action: 'Stretch sideways by 2 and upwards by −1',
      check: (s) => nearMat(s.M, [[2, 0], [0, -1]]),
      tip: { text: 'Click Stretch, then use the two sliders on the canvas.', presets: ['stretch'] },
      setup: () => { setDirect(I2, 'identity'); setSx(2); setSy(1); },
    },
    {
      title: 'Shear: slanting',
      concept: 'A shear slides the top of the square sideways while the bottom stays put, like pushing a deck of cards. The square slants, but its area stays the same.',
      action: 'Make a shear with k = 1',
      check: (s) => nearMat(s.M, [[1, 1], [0, 1]]),
      tip: { text: 'Click Shear, then use the slider. î stays put and ĵ moves sideways.', presets: ['shear'] },
      setup: () => { setDirect(I2, 'identity'); setK(0.5); },
    },
    {
      title: 'Mirror flips',
      concept: 'A flip is a mirror image. Before a flip, you turn counter-clockwise (left) to get from î to ĵ. After it, you turn clockwise.',
      action: 'Mirror left and right, so î points left',
      check: (s) => nearMat(s.M, [[-1, 0], [0, 1]]),
      tip: { text: 'There are three flips to try. Finish on Flip ↔.', presets: ['flipD', 'flipY', 'flipX'] },
      setup: () => setDirect(I2, 'identity'),
    },
    {
      title: 'How much area changes',
      concept: `The square started with area 1. Now its area is ${fmt(area, 2)}. Every other shape in the plane grows or shrinks by the same factor.`,
      action: 'Drag î and ĵ onto one line, so the area becomes 0',
      check: (s) => near(det2(s.M), 0),
      tip: { text: 'When both arrows lie on one line, the whole plane is squashed onto that line. Module 5 is all about this number.' },
      setup: () => setDirect([[2, 0], [0, 1]]),
    },
    {
      title: 'Two moves in a row',
      concept: 'Do one transformation and then another, and you get a new one. We write it $A \\times B$ and read it from right to left: $B$ goes first, then $A$.',
      action: 'Press Play and watch B, then A',
      check: (s) => s.playedOrder !== null,
      compose: true,
      setup: () => { setDirect([[2, 0], [0, 1]], 'stretch'); setSx(2); setSy(1); setB(turn(45)); setOrder('AB'); setPlayedOrder(null); },
    },
    {
      title: 'Order matters',
      concept: 'Rotating and then stretching is not the same as stretching and then rotating. Swap the order and compare the final shapes.',
      action: 'Choose B × A and press Play',
      check: (s) => s.playedOrder === 'BA',
      compose: true,
      setup: () => { setDirect([[2, 0], [0, 1]], 'stretch'); setSx(2); setSy(1); setB(turn(45)); setOrder('AB'); setPlayedOrder(null); },
    },
    {
      title: 'Your turn: experiment',
      concept: 'Drag î and ĵ, type numbers, or combine two moves with Compose. Try to guess the result before you look. Then take the quiz.',
      tip: { text: 'Try rotate then stretch, or squash everything onto a line.', presets: ['rotate', 'stretch', 'shear', 'identity'] },
      setup: () => setDirect(I2, 'identity'),
      free: true,
    },
  ];

  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { M, playedOrder });
  const def = learnMode ? stepDefs[currentStep] : stepDefs[stepDefs.length - 1];
  const composing = def.compose || (def.free && compose);

  useEffect(() => {
    setTipVisible(true);
    setPlaying(false);
    setCompose(false);
    if (learnMode) stepDefs[currentStep].setup?.();
    // Only when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, learnMode]);
  useEffect(() => {
    if (playing && playT >= 1) { const id = setTimeout(() => setPlaying(false), 800); return () => clearTimeout(id); }
  }, [playing, playT]);
  useEffect(() => { if (moving && moveT >= 1) setMoving(false); }, [moving, moveT]);

  // What the canvas shows right now.
  const s1 = stage(playT, 0.03, 0.45), s2 = stage(playT, 0.55, 0.97);
  const phase = playing ? (playT < 0.5 ? 1 : 2) : 0;
  const shownA = moving ? tween2(from, M, stage(moveT, 0, 1)) : M;
  const shown = !composing ? shownA : playing ? (s2 > 0 ? tween2(first, product, s2) : tween2(I2, first, s1)) : product;
  const D = det2(shown);
  const fill = near(D, 0) ? 'var(--color-neutral)' : D > 0 ? GREEN : RED;
  const iTip = [shown[0][0], shown[1][0]], jTip = [shown[0][1], shown[1][1]];

  const drag = useDragTargets({
    plane,
    snap: 0.25,
    targets: composing ? [] : [{ id: 'i', at: iTip }, { id: 'j', at: jTip }],
    onDrag: (id, x, y) => setDirect(id === 'i' ? [[x, M[0][1]], [y, M[1][1]]] : [[M[0][0], x], [M[1][0], y]]),
  });

  const resetAll = () => {
    plane.resetView(); setAngle(45); setSx(2); setSy(1); setK(0.5); setB(turn(45)); setOrder('AB');
    setDirect(def.compose ? [[2, 0], [0, 1]] : I2, def.compose ? 'stretch' : 'identity');
  };
  const centre = plane.toCanvas((iTip[0] + jTip[0]) / 2, (iTip[1] + jTip[1]) / 2);
  const chip = (on) => (on ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' } : { backgroundColor: 'var(--color-paper-2)', color: 'var(--color-ink-2)' });

  return (
    <LessonFrame
      toolbar={(
        <LessonTopBar plane={plane} learnMode={learnMode} onToggleLearn={() => setLearnMode(m => !m)} onReset={resetAll}>
          <div className="flex items-center gap-1 flex-wrap">
            {PRESETS.map(p => (
              <button key={p.key} onClick={() => applyPreset(p.key)} title={p.title} className="px-2.5 py-1 text-xs font-semibold rounded-lg" style={chip(preset === p.key)}>
                {p.label}
              </button>
            ))}
          </div>
          {def.free && <ToggleChip active={compose} onClick={() => setCompose(v => !v)} title="Combine two transformations">Compose</ToggleChip>}
        </LessonTopBar>
      )}
      step={learnMode && (
        <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)}>
          <QuickTip
            tip={def.tip && { text: def.tip.text, presets: def.tip.presets?.map(key => ({ key, label: LABEL[key] })) }}
            visible={tipVisible} onHide={() => setTipVisible(false)} onShow={() => setTipVisible(true)} onTry={applyPreset} activeKey={preset}
          />
        </StepCard>
      )}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={composing ? ['Press Play', 'Change A and B in the panel', 'Scroll to zoom'] : ['Drag the tips of î and ĵ', 'Or type numbers in the panel', 'Scroll to zoom']} />}
      panel={<>
        {composing && (
          <PanelCard title="Order">
            <div className="flex rounded-lg p-0.5" style={{ backgroundColor: 'var(--color-paper)' }}>
              {['AB', 'BA'].map(o => (
                <button key={o} onClick={() => { setOrder(o); setPlaying(false); }} aria-pressed={order === o} className="flex-1 px-2 py-1 text-xs font-bold rounded-md"
                  style={order === o ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' } : { color: 'var(--color-neutral)' }}>
                  {o[0]} × {o[1]}
                </button>
              ))}
            </div>
            <button onClick={() => { setPlayedOrder(order); setPlaying(true); setPlayRun(r => r + 1); }}
              className="w-full mt-2 px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
              style={{ backgroundColor: PURPLE, color: 'var(--color-paper)' }}>
              <Play className="w-3.5 h-3.5" /> Play
            </button>
            <div className="flex justify-center gap-2 mt-2 text-xs font-semibold">
              {names.map((n, i) => (
                <span key={n} className="px-2 py-0.5 rounded-full" style={{ backgroundColor: phase === i + 1 ? AMBER : 'var(--color-paper)', color: phase === i + 1 ? 'var(--color-paper)' : 'var(--color-neutral)' }}>
                  {i === 0 ? '1. first' : '2. then'} {n}
                </span>
              ))}
            </div>
          </PanelCard>
        )}
        <PanelCard title={composing ? 'Matrix A' : 'The matrix'}>
          <MatrixInput matrix={M} onChange={(m) => setDirect(m)} min={-3} max={3} label={composing ? 'A' : 'M'} />
          <p className="text-xs mt-2" style={{ color: 'var(--color-neutral)' }}>
            <span style={{ color: RED }}>Red column: where î lands.</span> <span style={{ color: GREEN }}>Green column: where ĵ lands.</span>
          </p>
        </PanelCard>
        {composing && (
          <PanelCard title="Matrix B">
            <MatrixInput matrix={B} onChange={(m) => { setPlaying(false); setB(m); }} min={-3} max={3} label="B" />
            <div className="flex flex-wrap gap-1 mt-2">
              {B_PRESETS.map(([l, m]) => (
                <button key={l} onClick={() => { setPlaying(false); setB(m); }} className="px-2 py-1 text-xs font-semibold rounded-md"
                  style={nearMat(B, m) ? chip(true) : { backgroundColor: 'var(--color-paper)', color: 'var(--color-ink-2)' }}>{l}</button>
              ))}
            </div>
          </PanelCard>
        )}
        {composing && (
          <PanelCard title="Both together">
            <div className="flex justify-center"><Matrix matrix={product} name={order} /></div>
          </PanelCard>
        )}
        {!composing && (
          <PanelCard title="What it does">
            <p className="text-sm font-semibold" style={{ color: 'var(--color-ink)' }}>{describe(M)}</p>
            <p className="text-sm mt-1" style={{ color: 'var(--color-ink-2)' }}>
              Area of the square: <b className="font-mono" style={{ color: near(det2(M), 0) ? 'var(--color-neutral)' : det2(M) > 0 ? GREEN : RED }}>{fmt(area, 2)}</b>{det2(M) < -1e-9 && ', flipped over'}
            </p>
          </PanelCard>
        )}
      </>}
    >
      <svg ref={svgRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', display: 'block', touchAction: 'none', cursor: drag.dragging ? 'grabbing' : 'default' }} {...drag.handlers}>
        <PlaneGrid plane={plane} />
        <TransformedGrid plane={plane} matrix={shown} color="var(--color-accent-2)" opacity={0.35} />
        <PlaneAxes plane={plane} showOriginLabel={false} />
        <WorldPolygon plane={plane} points={[[0, 0], [1, 0], [1, 1], [0, 1]]} fill="none" stroke="var(--color-neutral)" dashed strokeWidth={1.2} />
        <WorldPolygon plane={plane} points={[[0, 0], iTip, [iTip[0] + jTip[0], iTip[1] + jTip[1]], jTip]} fill={fill} fillOpacity={0.2} stroke={fill} strokeWidth={2} />
        {Math.abs(D) > 0.6 && (
          <text x={centre.x} y={centre.y} textAnchor="middle" dominantBaseline="middle" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)" fill={fill} pointerEvents="none">
            area {fmt(Math.abs(D), 2)}
          </text>
        )}
        <VectorArrow plane={plane} to={iTip} color={RED} width={4} label="î" />
        <VectorArrow plane={plane} to={jTip} color={GREEN} width={4} label="ĵ" />
        {!composing && <DragHandle plane={plane} at={iTip} color={RED} active={drag.dragging === 'i'} />}
        {!composing && <DragHandle plane={plane} at={jTip} color={GREEN} active={drag.dragging === 'j'} />}
      </svg>

      {!composing && ['rotate', 'stretch', 'shear'].includes(preset) && (
        <CanvasCard className="top-3 left-3 w-48">
          {preset === 'rotate' && <Slider label="Angle" ariaLabel="Angle" value={angle} min={0} max={360} step={15} format={(v) => `${v}°`}
            onChange={(v) => { setAngle(v); setDirect(matrixFor('rotate', { angle: v }), 'rotate'); }} />}
          {preset === 'stretch' && (
            <div className="space-y-2">
              <Slider label="Sideways" ariaLabel="Sideways" value={sx} min={-2} max={3} color={RED} format={fmt}
                onChange={(v) => { setSx(v); setDirect(matrixFor('stretch', { sx: v }), 'stretch'); }} />
              <Slider label="Upwards" ariaLabel="Upwards" value={sy} min={-2} max={3} color={GREEN} format={fmt}
                onChange={(v) => { setSy(v); setDirect(matrixFor('stretch', { sy: v }), 'stretch'); }} />
            </div>
          )}
          {preset === 'shear' && <Slider label="Slide the top by k" ariaLabel="Shear k" value={k} min={-2} max={2} step={0.25} color={GREEN} format={(v) => fmt(v, 2)}
            onChange={(v) => { setK(v); setDirect(matrixFor('shear', { k: v }), 'shear'); }} />}
        </CanvasCard>
      )}
    </LessonFrame>
  );
}
