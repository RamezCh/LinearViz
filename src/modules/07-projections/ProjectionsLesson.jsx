import { useState, useEffect } from 'react';
import {
  LessonFrame, LessonTopBar, StepCard, HintBar, PanelCard, Slider, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, VectorArrow, DragHandle, LineThrough,
  useDragTargets, useGuidedSteps, useLessonStep, useAnimationClock, stage,
} from '../../components/Lesson';
import { fmt, par, dot2, cross2, nearVec } from '../../utils/format';

const BLUE = 'var(--color-accent-2)';
const RED = 'var(--color-red)';
const GREEN = 'var(--color-emerald)';
const AMBER = 'var(--color-amber)';
const PURPLE = 'var(--color-sum)';

const QUIZ = [
  {
    q: 'Project $b = (2, 3)$ onto the line through $u = (1, 0)$. What is $p$?',
    options: ['$(2, 0)$', '$(0, 3)$', '$(2, 3)$', '$(3, 0)$'],
    answer: 0,
    why: '$\\frac{b \\cdot u}{u \\cdot u} = \\frac{2}{1} = 2$, so $p = 2u = (2, 0)$.',
  },
  {
    q: 'The leftover $e = b - p$ is always…',
    options: ['parallel to $u$', 'perpendicular to $u$', 'zero', 'longer than $b$'],
    answer: 1,
    why: 'The projection drops straight down onto the line, so what is left over meets the line at a right angle.',
  },
  {
    q: 'What does Gram–Schmidt make from two independent vectors?',
    options: ['Two perpendicular vectors with the same span', 'Two parallel vectors', 'The determinant', 'A single longer vector'],
    answer: 0,
    why: 'It keeps the first vector and removes the second one\'s shadow on it, leaving two perpendicular vectors that still span the plane.',
  },
];

// Right-angle mark at `at` between unit directions d1 and d2 (world units).
function RightAngle({ plane, at, d1, d2, size = 0.3, color = 'var(--color-neutral)' }) {
  const p = (k1, k2) => plane.toCanvas(at[0] + d1[0] * k1 + d2[0] * k2, at[1] + d1[1] * k1 + d2[1] * k2);
  const a = p(size, 0), b = p(size, size), c = p(0, size);
  return <path d={`M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y}`} fill="none" stroke={color} strokeWidth="1.3" />;
}
const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

export default function ProjectionsLesson() {
  const [u, setU] = useState([3, 1]);
  const [b, setB] = useState([1, 3]);
  const [qT, setQT] = useState(0.5);
  const [v1, setV1] = useState([3, 1]);
  const [v2, setV2] = useState([1, 2]);
  const [gsDone, setGsDone] = useState(false);
  const [normDone, setNormDone] = useState(false);
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [svgRef, plane] = usePlane({ extent: 5, initialZoom: 1 });

  const gsT = useAnimationClock(gsDone, 1300);
  const normT = useAnimationClock(normDone, 1100);

  const uu = dot2(u, u);
  const bu = dot2(b, u);
  const k = uu > 0 ? bu / uu : 0;
  const p = [k * u[0], k * u[1]];
  const e = [b[0] - p[0], b[1] - p[1]];
  const Q = [qT * u[0], qT * u[1]];
  const dist = (P) => Math.hypot(b[0] - P[0], b[1] - P[1]);

  // Gram–Schmidt on v1, v2.
  const k2 = dot2(v1, v1) > 0 ? dot2(v2, v1) / dot2(v1, v1) : 0;
  const shadow2 = [k2 * v1[0], k2 * v1[1]];
  const w2 = [v2[0] - shadow2[0], v2[1] - shadow2[1]];
  const g = stage(gsT, 0, 1);
  const v2Shown = gsDone ? [v2[0] - shadow2[0] * g, v2[1] - shadow2[1] * g] : v2;
  const n = stage(normT, 0, 1);
  const scaleTo1 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; const s = 1 + (1 / l - 1) * n; return [v[0] * s, v[1] * s]; };
  const v1Final = normDone ? scaleTo1(v1) : v1;
  const v2Final = normDone ? scaleTo1(w2) : v2Shown;

  const stepDefs = [
    {
      title: 'Perpendicular vectors',
      concept: `From module 1: two vectors are perpendicular exactly when their dot product is 0. Here $b \\cdot u = ${par(b[0])} \\cdot ${par(u[0])} + ${par(b[1])} \\cdot ${par(u[1])} = ${fmt(bu)}$.`,
      action: 'Make b perpendicular to u',
      check: (s) => s.bu === 0 && (s.b[0] !== 0 || s.b[1] !== 0),
      mode: 'proj', layers: [],
    },
    {
      title: 'A shadow on a line',
      concept: 'Shine a light straight down onto the line through $u$. The shadow of $b$ is its projection $p$: the point on the line right under the tip of $b$.',
      action: 'Drag b until its shadow p lands exactly on the tip of u',
      check: (s) => Math.abs(s.k - 1) < 1e-9,
      mode: 'proj', layers: ['line', 'proj'],
    },
    {
      title: 'The leftover is perpendicular',
      concept: `The part of $b$ that is left over, $e = b - p$, always meets the line at a right angle. Check the panel: $e \\cdot u$ stays 0 wherever you drag $b$.`,
      action: 'Drag b somewhere new and check that e · u is still 0',
      check: (s, e) => !nearVec(s.b, e.b),
      mode: 'proj', layers: ['line', 'proj', 'err'],
    },
    {
      title: 'The formula',
      concept: `$p = \\dfrac{b \\cdot u}{u \\cdot u}\\,u$. Here $\\dfrac{${fmt(bu)}}{${fmt(uu)}} = ${fmt(k, 2)}$, so $p = ${fmt(k, 2)}\\,u = (${fmt(p[0], 2)}, ${fmt(p[1], 2)})$.`,
      action: 'Make the shadow point backwards (a negative number)',
      check: (s) => s.k < 0,
      mode: 'proj', layers: ['line', 'proj', 'err'],
    },
    {
      title: 'The closest point',
      concept: 'Of all the points on the line, the projection is the closest one to $b$. Slide $Q$ along the line and watch the dashed distance: it is shortest when it meets the line at a right angle.',
      action: 'Move Q to the point on the line closest to b',
      check: (s) => Math.abs(s.qT - s.k) <= 0.125 + 1e-9,
      mode: 'proj', layers: ['line', 'q'],
    },
    {
      title: 'Gram–Schmidt',
      concept: 'Two vectors that are not perpendicular can be made perpendicular: keep $v_1$, and replace $v_2$ by $v_2$ minus its shadow on $v_1$. They still span the same plane.',
      action: 'Press "Remove the shadow"',
      check: (s) => s.gsDone,
      mode: 'gs',
    },
    {
      title: 'Unit length',
      concept: 'Finally divide each vector by its length so both have length 1. Perpendicular and length 1 together make an orthonormal basis: like î and ĵ, just turned.',
      action: 'Press "Make length 1"',
      check: (s) => s.normDone,
      mode: 'gs',
    },
    {
      title: 'Explore',
      concept: 'Drag $u$ and $b$, watch the shadow and the leftover. Then take the quiz.',
      mode: 'proj', layers: ['line', 'proj', 'err'],
    },
  ];

  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { b, bu, k, qT, gsDone, normDone });
  const def = learnMode ? stepDefs[currentStep] : stepDefs[stepDefs.length - 1];
  const has = (l) => def.layers?.includes(l);

  useEffect(() => {
    if (!learnMode) return;
    if (currentStep <= 3) { setU([3, 1]); setB([1, 3]); }
    if (currentStep === 4) { setU([3, 1]); setB([1, 2]); setQT(-1); }
    if (currentStep === 5) { setGsDone(false); setNormDone(false); }
    if (currentStep === 6) { setGsDone(true); setNormDone(false); }
    if ((currentStep === 5 || currentStep === 6) && cross2(v1, v2) === 0) { setV1([3, 1]); setV2([1, 2]); }
    // Only when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, learnMode]);

  const drag = useDragTargets({
    plane,
    targets: def.mode === 'gs'
      ? [{ id: 'v1', at: v1, disabled: gsDone }, { id: 'v2', at: v2, disabled: gsDone }]
      : [{ id: 'u', at: u }, { id: 'b', at: b }],
    onDrag: (id, x, y) => {
      if (id === 'u') { if (x !== 0 || y !== 0) setU([x, y]); }
      else if (id === 'b') setB([x, y]);
      else if (id === 'v1') { if (x !== 0 || y !== 0) setV1([x, y]); }
      else setV2([x, y]);
    },
  });

  const resetAll = () => {
    setU([3, 1]); setB([1, 3]); setQT(0.5); setV1([3, 1]); setV2([1, 2]); setGsDone(false); setNormDone(false);
    plane.resetView();
  };
  const ud = unit(u);
  const parallel = cross2(v1, v2) === 0;

  return (
    <LessonFrame
      toolbar={<LessonTopBar plane={plane} learnMode={learnMode} onToggleLearn={() => setLearnMode(m => !m)} onReset={resetAll} />}
      step={learnMode && <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={def.mode === 'gs' ? ['Drag v₁ and v₂ before pressing the button', 'Scroll to zoom'] : ['Drag the tips of u and b', 'Scroll to zoom', 'Alt+drag to move the view']} />}
      panel={def.mode === 'gs' ? <>
        <PanelCard title="Gram–Schmidt">
          <div className="text-sm font-mono space-y-1" style={{ color: 'var(--color-ink)' }}>
            <div>shadow of v₂ on v₁ = {fmt(k2, 2)}·v₁</div>
            <div>new v₂ = v₂ − shadow = ({fmt(w2[0], 2)}, {fmt(w2[1], 2)})</div>
            <div>v₁ · new v₂ = <b style={{ color: GREEN }}>{fmt(dot2(v1, w2), 2)}</b></div>
          </div>
          {parallel && <p className="text-sm mt-2" style={{ color: RED }}>v₁ and v₂ are on one line, so nothing would be left. Drag one of them away.</p>}
          <button onClick={() => setGsDone(true)} disabled={gsDone || parallel}
            className="w-full mt-3 px-3 py-2 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: AMBER, color: 'var(--color-paper)', opacity: gsDone ? 0.5 : 1 }}>
            Remove the shadow
          </button>
          <button onClick={() => setNormDone(true)} disabled={!gsDone || normDone}
            className="w-full mt-2 px-3 py-2 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: PURPLE, color: 'var(--color-paper)', opacity: !gsDone || normDone ? 0.5 : 1 }}>
            Make length 1
          </button>
          <button onClick={() => { setGsDone(false); setNormDone(false); }} className="w-full mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: 'var(--color-paper)', color: 'var(--color-ink-2)', border: '1px solid var(--color-rule)' }}>
            Start again
          </button>
        </PanelCard>
        {normDone && (
          <PanelCard title="Orthonormal basis">
            <div className="text-sm font-mono space-y-1" style={{ color: 'var(--color-ink)' }}>
              <div>q₁ = ({fmt(unit(v1)[0], 2)}, {fmt(unit(v1)[1], 2)})</div>
              <div>q₂ = ({fmt(unit(w2)[0], 2)}, {fmt(unit(w2)[1], 2)})</div>
              <div>lengths: 1 and 1 · q₁ · q₂ = 0</div>
            </div>
          </PanelCard>
        )}
      </> : <>
        <PanelCard title="Dot product">
          <div className="text-sm font-mono text-center" style={{ color: 'var(--color-ink)' }}>
            <b style={{ color: RED }}>b</b> · <b style={{ color: BLUE }}>u</b> = {fmt(bu)}
          </div>
        </PanelCard>
        {(has('proj') || has('err')) && (
          <PanelCard title="Projection">
            <div className="text-sm font-mono space-y-1" style={{ color: 'var(--color-ink)' }}>
              {(!learnMode || currentStep >= 3) && <div>(b·u)/(u·u) = {fmt(bu)}/{fmt(uu)} = {fmt(k, 2)}</div>}
              <div><b style={{ color: AMBER }}>p</b> = ({fmt(p[0], 2)}, {fmt(p[1], 2)})</div>
              {has('err') && <div><b style={{ color: PURPLE }}>e</b> = b − p = ({fmt(e[0], 2)}, {fmt(e[1], 2)})</div>}
              {has('err') && <div>e · u = <b style={{ color: GREEN }}>{fmt(dot2(e, u), 2)}</b></div>}
            </div>
          </PanelCard>
        )}
        {has('q') && (
          <PanelCard title="Point Q on the line">
            <Slider label="Q = t·u" ariaLabel="Q position" value={qT} onChange={setQT} min={-2} max={3} step={0.25} color={AMBER} format={(v) => `t = ${fmt(v, 2)}`} />
            <div className="text-sm font-mono mt-2" style={{ color: 'var(--color-ink)' }}>distance from b to Q: <b>{fmt(dist(Q), 2)}</b></div>
            <div className="text-sm font-mono" style={{ color: 'var(--color-neutral)' }}>shortest possible: {fmt(dist(p), 2)}</div>
          </PanelCard>
        )}
      </>}
    >
      <svg ref={svgRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', display: 'block', touchAction: 'none', cursor: drag.dragging ? 'grabbing' : 'default' }} {...drag.handlers}>
        <PlaneGrid plane={plane} />
        <PlaneAxes plane={plane} showOriginLabel={false} />

        {def.mode === 'proj' && (
          <g>
            {(has('line') || has('q')) && <LineThrough plane={plane} dir={u} color={BLUE} opacity={0.55} />}
            {has('proj') && (() => {
              const B = plane.toCanvas(b[0], b[1]); const Pp = plane.toCanvas(p[0], p[1]);
              return <line x1={B.x} y1={B.y} x2={Pp.x} y2={Pp.y} stroke="var(--color-neutral)" strokeWidth="1.5" strokeDasharray="5 4" />;
            })()}
            {has('proj') && Math.hypot(e[0], e[1]) > 0.3 && Math.abs(k) * Math.sqrt(uu) > 0.3 && (
              <RightAngle plane={plane} at={p} d1={k >= 0 ? [-ud[0], -ud[1]] : ud} d2={unit(e)} />
            )}
            {has('proj') && <VectorArrow plane={plane} to={p} color={AMBER} width={6} label="p" labelOffset={[8, 18]} />}
            {has('err') && <VectorArrow plane={plane} from={p} to={b} color={PURPLE} width={2.5} label="e" labelOffset={[10, 0]} />}
            {!has('proj') && bu === 0 && (b[0] || b[1]) && <RightAngle plane={plane} at={[0, 0]} d1={ud} d2={unit(b)} size={0.4} />}
            {has('q') && (() => {
              const B = plane.toCanvas(b[0], b[1]); const Qs = plane.toCanvas(Q[0], Q[1]);
              const best = Math.abs(qT - k) <= 0.125 + 1e-9;
              return (
                <g>
                  <line x1={B.x} y1={B.y} x2={Qs.x} y2={Qs.y} stroke={best ? GREEN : AMBER} strokeWidth="2" strokeDasharray="6 4" />
                  <circle cx={Qs.x} cy={Qs.y} r={7} fill={best ? GREEN : AMBER} />
                  <text x={Qs.x + 10} y={Qs.y + 18} fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={best ? GREEN : AMBER}>Q</text>
                </g>
              );
            })()}
            <VectorArrow plane={plane} to={u} color={BLUE} label="u" showCoords />
            <VectorArrow plane={plane} to={b} color={RED} label="b" showCoords />
            <DragHandle plane={plane} at={u} color={BLUE} active={drag.dragging === 'u'} />
            <DragHandle plane={plane} at={b} color={RED} active={drag.dragging === 'b'} />
          </g>
        )}

        {def.mode === 'gs' && (
          <g>
            <LineThrough plane={plane} dir={v1} color={RED} opacity={0.4} />
            {gsDone && !normDone && (
              <g opacity={1 - g * 0.6}>
                <VectorArrow plane={plane} to={shadow2} color={AMBER} width={5} label="shadow" labelOffset={[8, 18]} />
              </g>
            )}
            {gsDone && g >= 1 && Math.hypot(w2[0], w2[1]) > 0.2 && (
              <RightAngle plane={plane} at={[0, 0]} d1={unit(v1)} d2={unit(w2)} size={normDone ? 0.15 : 0.35} />
            )}
            <VectorArrow plane={plane} to={v1Final} color={RED} label={normDone ? 'q₁' : 'v₁'} showCoords={!normDone} />
            <VectorArrow plane={plane} to={v2Final} color={GREEN} label={normDone ? 'q₂' : 'v₂'} showCoords={!gsDone} />
            {!gsDone && <DragHandle plane={plane} at={v1} color={RED} active={drag.dragging === 'v1'} />}
            {!gsDone && <DragHandle plane={plane} at={v2} color={GREEN} active={drag.dragging === 'v2'} />}
            {normDone && (() => {
              const o = plane.toCanvas(0, 0);
              return <circle cx={o.x} cy={o.y} r={plane.ppu} fill="none" stroke="var(--color-neutral)" strokeDasharray="3 4" strokeOpacity={n * 0.6} />;
            })()}
          </g>
        )}
      </svg>
    </LessonFrame>
  );
}
