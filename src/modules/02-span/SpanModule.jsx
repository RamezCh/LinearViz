import { useState, useEffect, useMemo } from 'react';
import {
  LessonFrame, LessonTopBar, StepCard, HintBar, PanelCard, Slider, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, VectorArrow, DragHandle, LineThrough,
  useDragTargets, useGuidedSteps, useLessonStep, useAnimationClock,
} from '../../components/Lesson';
import { fmt, par, cross2, nearVec } from '../../utils/format';

const RED = 'var(--color-red)';
const GREEN = 'var(--color-emerald)';
const PURPLE = 'var(--color-sum)';
const AMBER = 'var(--color-amber)';

const START = { v: [2, 1], w: [-1, 1], u: [1, -2], c1: 1, c2: 1 };
const TARGET = [-1, 4]; // = 1·v + 3·w with the start vectors
const POINT_P = [3, 2]; // point whose recipe the basis step shows

// Coefficients (a, b) with a·v + b·w = p, or null when v, w are dependent.
const recipe = (v, w, p) => {
  const d = cross2(v, w);
  if (Math.abs(d) < 1e-9) return null;
  return [cross2(p, w) / d, cross2(v, p) / d];
};

// "a·v + b·w" with a proper minus sign when b is negative.
function Recipe({ a, b }) {
  return (
    <>
      <span style={{ color: RED }}>{fmt(a, 2)}</span>·v {b < 0 ? '−' : '+'} <span style={{ color: GREEN }}>{fmt(Math.abs(b), 2)}</span>·w
    </>
  );
}

const QUIZ = [
  {
    q: 'What is the span of a single non-zero vector $v$?',
    options: ['Just the point $v$', 'The line through the origin along $v$', 'The whole plane', 'Nothing at all'],
    answer: 1,
    why: 'Every $c\\,v$ lies on the line through the origin in the direction of $v$.',
  },
  {
    q: '$v = (1, 2)$ and $w = (2, 4)$. What do they span?',
    options: ['The whole plane', 'A line through the origin', 'Only the origin', 'A circle'],
    answer: 1,
    why: '$w = 2v$, so they are dependent and every combination stays on one line.',
  },
  {
    q: 'With the standard basis $\\hat{\\imath}, \\hat{\\jmath}$, what is the recipe for the point $(4, -1)$?',
    options: ['$c_1 = 4,\\ c_2 = -1$', '$c_1 = -1,\\ c_2 = 4$', '$c_1 = 4,\\ c_2 = 1$', 'There is no recipe'],
    answer: 0,
    why: '$(4, -1) = 4\\hat{\\imath} + (-1)\\hat{\\jmath}$: with the standard basis the recipe is just the coordinates.',
  },
];

export default function SpanModule() {
  const [v, setV] = useState(START.v);
  const [w, setW] = useState(START.w);
  const [u, setU] = useState(START.u);
  const [c1, setC1] = useState(START.c1);
  const [c2, setC2] = useState(START.c2);
  const [painted, setPainted] = useState(false);
  const [paintRun, setPaintRun] = useState(0);
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);

  const [svgRef, plane] = usePlane({ extent: 6, initialZoom: 1.1 });
  const paintT = useAnimationClock(painted, 1400, paintRun);

  const result = [c1 * v[0] + c2 * w[0], c1 * v[1] + c2 * w[1]];
  const dependent = Math.abs(cross2(v, w)) < 1e-9;
  const uRecipe = recipe(v, w, u);
  const pRecipe = recipe(v, w, POINT_P);

  const stepDefs = [
    {
      title: 'Scaling one vector',
      concept: `Multiply $v$ by a number (call it $c_1$) and you get another arrow on the same line through the origin: $${fmt(c1)}\\,v = (${fmt(c1 * v[0])}, ${fmt(c1 * v[1])})$. Using $v$ alone, the dashed line is everything you can reach.`,
      action: 'Use the c₁ slider to make c₁v point the opposite way',
      check: (s) => s.c1 < 0,
      layers: ['c1', 'line-v'],
    },
    {
      title: 'Combining two vectors',
      concept: `Now scale both and add them tip to tail: $c_1 v + c_2 w$. This is a linear combination of $v$ and $w$. Right now it lands at $(${fmt(result[0])}, ${fmt(result[1])})$.`,
      action: 'Use both sliders to land the purple arrow inside the orange ring',
      check: (s) => nearVec(s.result, TARGET),
      layers: ['w', 'c1', 'c2', 'combo', 'target'],
    },
    {
      title: 'The span',
      concept: 'The span of $v$ and $w$ is every point you can reach with some $c_1$ and $c_2$. Paint lots of combinations at once: these two reach the whole plane.',
      action: 'Press "Paint the span" in the panel',
      check: (s) => s.painted,
      layers: ['w', 'paint'],
    },
    {
      title: 'When the span collapses',
      concept: 'Drag $w$ onto the dashed line through $v$. Then $w$ is just a stretched copy of $v$, and every combination stays on that one line.',
      action: 'Make w point along v\'s line',
      check: (s) => s.dependent && (s.w[0] !== 0 || s.w[1] !== 0),
      layers: ['w', 'paint', 'line-v', 'badge'],
    },
    {
      title: 'Independent or not',
      concept: dependent
        ? 'Right now $v$ and $w$ are dependent: one is a multiple of the other, so together they only reach a line.'
        : 'Right now $v$ and $w$ are independent: neither is a multiple of the other, so together they reach the whole plane.',
      action: 'Make v and w independent again',
      check: (s) => !s.dependent,
      layers: ['w', 'paint', 'badge'],
    },
    {
      title: 'A basis',
      concept: 'Two independent vectors in the plane form a basis: every point has exactly one recipe $(c_1, c_2)$. The standard basis is $\\hat{\\imath} = (1, 0)$ and $\\hat{\\jmath} = (0, 1)$, where the recipe is just the coordinates.',
      action: 'Drag v to (1, 0) and w to (0, 1), then read the recipe for P',
      check: (s) => nearVec(s.v, [1, 0]) && nearVec(s.w, [0, 1]),
      layers: ['w', 'point-p', 'badge'],
    },
    {
      title: 'A third vector',
      concept: 'Add a third vector $u$. Because $v$ and $w$ already reach everything, $u$ is just another combination of them: it adds no new direction.',
      action: 'Drag u somewhere new and read its recipe',
      check: (s, e) => !nearVec(s.u, e.u),
      layers: ['w', 'u'],
    },
    {
      title: 'Explore',
      concept: 'Drag the vectors, change the sliders and paint the span. When you are ready, take the quiz.',
      layers: ['w', 'c1', 'c2', 'combo', 'paint', 'badge'],
    },
  ];

  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { c1, result, painted, dependent, v, w, u });
  const layers = new Set(learnMode ? stepDefs[currentStep].layers : stepDefs[stepDefs.length - 1].layers);
  const has = (l) => layers.has(l);

  // Entering a step: set up what it needs.
  useEffect(() => {
    if (!learnMode) return;
    if (currentStep <= 2) { setV(START.v); setW(START.w); setC1(1); setC2(1); }
    setPainted(currentStep === 3 || currentStep === 4);
    if (currentStep === 3 || currentStep === 5) { setV(START.v); setW(START.w); }
    if (currentStep === 4) { setV(START.v); setW([-2, -1]); }           // starts dependent
    if (currentStep === 6 && dependent) { setV(START.v); setW(START.w); }
    if (currentStep === 6) setU(START.u);
    // Only when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, learnMode]);

  const targets = [
    { id: 'v', at: v },
    { id: 'w', at: w, disabled: !has('w') },
    { id: 'u', at: u, disabled: !has('u') },
  ];
  const drag = useDragTargets({
    plane,
    targets,
    onDrag: (id, x, y) => (id === 'v' ? setV([x, y]) : id === 'w' ? setW([x, y]) : setU([x, y])),
  });

  // Dots for many combinations; revealed from the centre outwards while painting.
  const dots = useMemo(() => {
    const out = [];
    for (let a = -6; a <= 6; a += 0.5) {
      for (let b = -6; b <= 6; b += 0.5) {
        const p = [a * v[0] + b * w[0], a * v[1] + b * w[1]];
        if (Math.abs(p[0]) <= 12 && Math.abs(p[1]) <= 9) out.push({ p, r: Math.max(Math.abs(a), Math.abs(b)) });
      }
    }
    return out;
  }, [v, w]);

  const resetAll = () => {
    setV(START.v); setW(START.w); setU(START.u); setC1(1); setC2(1); setPainted(false);
    plane.resetView();
  };

  const paintFrac = painted ? paintT : 0;
  const c1v = [c1 * v[0], c1 * v[1]];

  return (
    <LessonFrame
      toolbar={<LessonTopBar plane={plane} learnMode={learnMode} onToggleLearn={() => setLearnMode(m => !m)} onReset={resetAll} />}
      step={learnMode && (
        <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />
      )}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={['Drag the arrow tips', 'Scroll to zoom', 'Alt+drag to move the view']} />}
      panel={<>
        {(has('c1') || has('c2')) && (
          <PanelCard title="Scale the vectors">
            <div className="space-y-2">
              {has('c1') && <Slider label={<>c₁ (scales <b style={{ color: RED }}>v</b>)</>} ariaLabel="c1" value={c1} onChange={setC1} min={-4} max={4} color={RED} format={fmt} />}
              {has('c2') && <Slider label={<>c₂ (scales <b style={{ color: GREEN }}>w</b>)</>} ariaLabel="c2" value={c2} onChange={setC2} min={-4} max={4} color={GREEN} format={fmt} />}
            </div>
            {has('combo') && (
              <div className="mt-3 text-xs font-mono text-center p-2 rounded-lg" style={{ backgroundColor: 'var(--color-paper)', color: 'var(--color-ink)' }}>
                <span style={{ color: RED }}>{par(c1)}·({fmt(v[0])}, {fmt(v[1])})</span>
                {' + '}
                <span style={{ color: GREEN }}>{par(c2)}·({fmt(w[0])}, {fmt(w[1])})</span>
                <div className="mt-1 font-semibold" style={{ color: PURPLE }}>= ({fmt(result[0])}, {fmt(result[1])})</div>
              </div>
            )}
          </PanelCard>
        )}

        {has('paint') && (
          <PanelCard title="The span">
            <button
              onClick={() => { setPainted(true); setPaintRun(r => r + 1); }}
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: PURPLE, color: 'var(--color-paper)' }}
            >
              {painted ? 'Paint again' : 'Paint the span'}
            </button>
            <p className="text-sm mt-2" style={{ color: 'var(--color-neutral)' }}>
              Each dot is one combination c₁v + c₂w. Only some are drawn; the span has no gaps.
            </p>
          </PanelCard>
        )}

        {has('badge') && (
          <PanelCard title="v and w are">
            <div className="text-center py-2 rounded-lg font-semibold text-sm"
              style={{
                backgroundColor: dependent ? 'color-mix(in oklch, var(--color-red) 12%, transparent)' : 'color-mix(in oklch, var(--color-emerald) 12%, transparent)',
                color: dependent ? RED : GREEN,
              }}>
              {!dependent ? 'Independent: they span the plane' : v[0] || v[1] || w[0] || w[1] ? 'Dependent: they span a line' : 'Both zero: they span only the origin'}
            </div>
          </PanelCard>
        )}

        {has('point-p') && (
          <PanelCard title="Recipe for P = (3, 2)">
            {pRecipe ? (
              <div className="text-sm font-mono text-center" style={{ color: 'var(--color-ink)' }}>
                P = <Recipe a={pRecipe[0]} b={pRecipe[1]} />
              </div>
            ) : (
              <p className="text-sm" style={{ color: 'var(--color-neutral)' }}>No recipe: v and w only reach a line, and P is not on it.</p>
            )}
          </PanelCard>
        )}

        {has('u') && (
          <PanelCard title="Recipe for u">
            {uRecipe ? (
              <div className="text-sm font-mono text-center" style={{ color: 'var(--color-ink)' }}>
                <span style={{ color: AMBER }}>u</span> = <Recipe a={uRecipe[0]} b={uRecipe[1]} />
              </div>
            ) : (
              <p className="text-sm" style={{ color: 'var(--color-neutral)' }}>v and w are dependent, so they cannot build every u.</p>
            )}
          </PanelCard>
        )}

        <PanelCard title="Vectors">
          <div className="text-sm font-mono space-y-1" style={{ color: 'var(--color-ink)' }}>
            <div><b style={{ color: RED }}>v</b> = ({fmt(v[0])}, {fmt(v[1])})</div>
            {has('w') && <div><b style={{ color: GREEN }}>w</b> = ({fmt(w[0])}, {fmt(w[1])})</div>}
            {has('u') && <div><b style={{ color: AMBER }}>u</b> = ({fmt(u[0])}, {fmt(u[1])})</div>}
          </div>
        </PanelCard>
      </>}
    >
      <svg ref={svgRef} className={`lesson-canvas ${drag.dragging !== null ? 'dragging' : ''}`} {...drag.handlers}>
        <PlaneGrid plane={plane} />
        <PlaneAxes plane={plane} showOriginLabel={false} />

        {has('paint') && painted && (
          <g>
            {dependent && (v[0] || v[1] || w[0] || w[1]) && (
              <LineThrough plane={plane} dir={v[0] || v[1] ? v : w} color={PURPLE} opacity={0.6} dashed={false} width={6} />
            )}
            {/* One path for all dots: hundreds of separate circles made dragging heavier. */}
            <path d={dots.filter(d => d.r <= paintFrac * 6.01).map((d) => { const c = plane.toCanvas(d.p[0], d.p[1]); return `M${c.x.toFixed(1)} ${c.y.toFixed(1)}h0`; }).join('')}
              stroke={PURPLE} strokeWidth={5.2} strokeLinecap="round" strokeOpacity={0.55} fill="none" />
          </g>
        )}

        {has('line-v') && <LineThrough plane={plane} dir={v} color={RED} />}

        {has('target') && (() => {
          const t = plane.toCanvas(TARGET[0], TARGET[1]);
          const hit = nearVec(result, TARGET);
          return <circle cx={t.x} cy={t.y} r={hit ? 11 : 9} fill={hit ? AMBER : 'none'} fillOpacity={0.35} stroke={AMBER} strokeWidth={3} />;
        })()}

        {has('point-p') && (() => {
          const t = plane.toCanvas(POINT_P[0], POINT_P[1]);
          return <g><circle cx={t.x} cy={t.y} r={6} fill={AMBER} /><text x={t.x + 10} y={t.y - 10} fill={AMBER} fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">P</text></g>;
        })()}

        {has('combo') ? (
          <g>
            <VectorArrow plane={plane} to={c1v} color={RED} width={2.5} dashed />
            <VectorArrow plane={plane} from={c1v} to={result} color={GREEN} width={2.5} dashed />
            <VectorArrow plane={plane} to={result} color={PURPLE} width={4.5} label={`${fmt(c1)}v ${c2 < 0 ? '−' : '+'} ${fmt(Math.abs(c2))}w`} />
          </g>
        ) : has('c1') && (
          <VectorArrow plane={plane} to={c1v} color={PURPLE} width={4.5} label={`${fmt(c1)}v`} labelOffset={[12, 16]} />
        )}

        {has('u') && uRecipe && (
          <g opacity={0.8}>
            <VectorArrow plane={plane} to={[uRecipe[0] * v[0], uRecipe[0] * v[1]]} color={RED} width={1.8} dashed />
            <VectorArrow plane={plane} from={[uRecipe[0] * v[0], uRecipe[0] * v[1]]} to={u} color={GREEN} width={1.8} dashed />
          </g>
        )}

        <VectorArrow plane={plane} to={v} color={RED} label="v" showCoords />
        {has('w') && <VectorArrow plane={plane} to={w} color={GREEN} label="w" showCoords />}
        {has('u') && <VectorArrow plane={plane} to={u} color={AMBER} label="u" showCoords />}
        <DragHandle plane={plane} at={v} color={RED} drag={drag} id="v" />
        {has('w') && <DragHandle plane={plane} at={w} color={GREEN} drag={drag} id="w" />}
        {has('u') && <DragHandle plane={plane} at={u} color={AMBER} drag={drag} id="u" />}
      </svg>
    </LessonFrame>
  );
}
