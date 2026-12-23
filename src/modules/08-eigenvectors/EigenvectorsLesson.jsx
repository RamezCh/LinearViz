import { useState, useEffect } from 'react';
import { RotateCw } from 'lucide-react';
import {
  LessonFrame, LessonTopBar, StepCard, HintBar, PanelCard, MatrixInput, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, VectorArrow, DragHandle, TransformedGrid, LineThrough,
  useDragTargets, useGuidedSteps, useLessonStep, useAnimationClock,
} from '../../components/Lesson';
import { fmt, apply2, cross2, nearMat, nearVec } from '../../utils/format';

const PURPLE = 'var(--color-sum)';
const AMBER = 'var(--color-amber)';
const INK = 'var(--color-neutral)';

const PRESETS = {
  stretch: { label: 'Stretch', m: [[2, 1], [1, 2]] },
  shear: { label: 'Shear', m: [[1, 1], [0, 1]] },
  flip: { label: 'Flip', m: [[0, 1], [1, 0]] },
  squash: { label: 'Squash', m: [[1, 1], [1, 1]] },
  rotate: { label: 'Rotate 90°', m: [[0, -1], [1, 0]] },
};

// "λ² − 4λ + 3" with proper signs, skipping zero terms.
const polyText = (T, D, l, sq = '^2') => {
  const term = (n, s, hideOne) => (Math.abs(n) < 1e-9 ? '' : ` ${n < 0 ? '−' : '+'} ${hideOne && Math.abs(Math.abs(n) - 1) < 1e-9 ? '' : fmt(Math.abs(n), 2)}${s}`);
  return `${l}${sq}${term(-T, l, true)}${term(D, '')}`;
};

// Real eigenvalues with a unit eigenvector each, or [] when they are complex.
function eigen(M) {
  const [[a, b], [c, d]] = M;
  const T = a + d;
  const D = a * d - b * c;
  const disc = T * T - 4 * D;
  if (disc < -1e-12) return { T, D, disc, pairs: [] };
  const r = Math.sqrt(Math.max(0, disc));
  const lams = r < 1e-12 ? [T / 2] : [(T + r) / 2, (T - r) / 2];
  const pairs = [];
  for (const l of lams) {
    let v;
    if (Math.abs(b) > 1e-12) v = [b, l - a];
    else if (Math.abs(c) > 1e-12) v = [l - d, c];
    else { // diagonal matrix: both axes are eigen-directions
      if (Math.abs(l - a) < 1e-12) pairs.push({ l, v: [1, 0] });
      if (Math.abs(l - d) < 1e-12 && !(Math.abs(a - d) < 1e-12 && pairs.length)) pairs.push({ l, v: [0, 1] });
      continue;
    }
    const n = Math.hypot(v[0], v[1]);
    pairs.push({ l, v: [v[0] / n, v[1] / n] });
  }
  return { T, D, disc, pairs };
}

const QUIZ = [
  {
    q: '$v$ is an eigenvector of $M$ with eigenvalue $\\lambda = 3$. What is $Mv$?',
    options: ['$3v$', '$v + 3$', '$v$', '$-3v$'],
    answer: 0,
    why: 'That is the definition: $Mv = \\lambda v$, so $M$ just stretches $v$ by 3.',
  },
  {
    q: 'What are the eigenvalues of $\\begin{pmatrix} 2 & 0 \\\\ 0 & 5 \\end{pmatrix}$?',
    options: ['$2$ and $5$', '$0$ and $7$', '$7$ and $10$', '$1$ and $1$'],
    answer: 0,
    why: 'It stretches $\\hat{\\imath}$ by 2 and $\\hat{\\jmath}$ by 5. For a diagonal matrix the eigenvalues are the diagonal entries.',
  },
  {
    q: 'Why does a $90^\\circ$ rotation have no real eigenvectors?',
    options: ['Every vector changes direction', 'Its determinant is 0', 'It stretches everything by 2', 'It has too many to count'],
    answer: 0,
    why: 'A rotation turns every non-zero vector, so none stays on its own line.',
  },
];

export default function EigenvectorsLesson() {
  const [M, setM] = useState(PRESETS.stretch.m);
  const [v, setV] = useState([1, 0]);
  const [sweeping, setSweeping] = useState(false);
  const [sweepRun, setSweepRun] = useState(0);
  const [swept, setSwept] = useState(false);
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [svgRef, plane] = usePlane({ extent: 5, initialZoom: 1 });

  const sweepT = useAnimationClock(sweeping, 6000, sweepRun);
  const theta = sweepT * 2 * Math.PI;
  const R = 2;
  const vShown = sweeping ? [R * Math.cos(theta), R * Math.sin(theta)] : v;
  const Mv = apply2(M, vShown);
  const nonZero = Math.hypot(vShown[0], vShown[1]) > 1e-9;
  const aligned = nonZero && Math.abs(cross2(vShown, Mv)) < 1e-6 * Math.max(1, Math.hypot(Mv[0], Mv[1]));
  const lambda = aligned ? (Math.abs(vShown[0]) > Math.abs(vShown[1]) ? Mv[0] / vShown[0] : Mv[1] / vShown[1]) : null;
  const eig = eigen(M);
  const presetKey = Object.keys(PRESETS).find(k => nearMat(M, PRESETS[k].m));

  const stepDefs = [
    {
      title: 'Most vectors change direction',
      concept: 'Drag $v$. The matrix sends it to $Mv$ (purple). Usually $Mv$ points off the dashed line through $v$: the matrix knocks it onto a new direction.',
      action: 'Drag v somewhere new',
      check: (s, e) => !nearVec(s.v, e.v),
      layers: [],
    },
    {
      title: 'Special directions',
      concept: 'For a few directions, $Mv$ stays on the line through $v$: $Mv = \\lambda v$. Those vectors are eigenvectors, and the number $\\lambda$ ("lambda") is the eigenvalue: how much they get stretched.',
      action: 'Find a v whose Mv lands on v\'s dashed line',
      check: (s) => s.aligned && !s.sweeping,
      layers: [],
    },
    {
      title: 'Sweep around the circle',
      concept: 'Press Sweep: $v$ turns all the way round and $Mv$ follows. Amber dots mark the places where they line up.',
      action: 'Press Sweep',
      check: (s) => s.swept,
      layers: ['sweep', 'eigen-lines'],
    },
    {
      title: 'The eigenvalue is the stretch',
      concept: eig.pairs.length === 2
        ? `This matrix stretches one eigen-direction by $\\lambda_1 = ${fmt(eig.pairs[0].l, 2)}$ and the other by $\\lambda_2 = ${fmt(eig.pairs[1].l, 2)}$. A vector with $\\lambda = 1$ is not changed at all.`
        : 'Each eigen-direction has its own stretch factor $\\lambda$. A vector with $\\lambda = 1$ is not changed at all.',
      action: 'Find a direction that is not stretched at all (λ = 1)',
      check: (s) => s.aligned && Math.abs(s.lambda - 1) < 1e-6,
      layers: ['eigen-lines', 'eigen'],
      reset: 'stretch',
    },
    {
      title: 'Flips and squashes',
      concept: 'A negative $\\lambda$ means $Mv$ points backwards along the line. $\\lambda = 0$ means $v$ is squashed all the way to the origin.',
      action: 'Pick "Squash" and find a v that lands on the origin',
      check: (s) => s.presetKey === 'squash' && s.aligned && Math.abs(s.lambda) < 1e-9,
      layers: ['eigen-lines', 'eigen', 'presets'],
    },
    {
      title: 'Rotations have none',
      concept: 'A rotation turns every vector, so no direction stays on its own line: there are no real eigenvectors. (Its eigenvalues are complex numbers, a topic for later.)',
      action: 'Pick "Rotate 90°" and press Sweep',
      check: (s) => s.presetKey === 'rotate' && s.swept,
      layers: ['eigen-lines', 'eigen', 'presets', 'sweep'],
      clearSwept: true,
    },
    {
      title: 'Computing them',
      concept: `On paper: $Mv = \\lambda v$ has a non-zero answer only when $\\det(M - \\lambda I) = 0$. For $2 \\times 2$ that is $\\lambda^2 - (a + d)\\lambda + (ad - bc) = 0$. Here: $${polyText(eig.T, eig.D, '\\lambda')} = 0$.`,
      action: 'Type your own matrix and read its eigenvalues',
      check: (s) => !s.presetKey,
      layers: ['eigen-lines', 'eigen', 'presets', 'poly'],
      reset: 'stretch',
    },
    {
      title: 'Explore',
      concept: 'Try matrices of your own, drag $v$ and sweep. Can you guess the eigen-directions before you look? Then take the quiz.',
      layers: ['eigen-lines', 'eigen', 'presets', 'poly', 'sweep'],
    },
  ];

  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { v, aligned, sweeping, swept, lambda, presetKey });
  const def = learnMode ? stepDefs[currentStep] : stepDefs[stepDefs.length - 1];
  const has = (l) => def.layers.includes(l);

  useEffect(() => {
    if (!learnMode) return;
    if (currentStep === 1 || currentStep === 3) setV([1, 0]); // not an eigenvector
    setSweeping(false);
    const d = stepDefs[currentStep];
    if (d.reset) setM(PRESETS[d.reset].m);
    if (d.clearSwept || currentStep === 2) setSwept(false);
    if (currentStep <= 2) setM(PRESETS.stretch.m);
    // Only when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, learnMode]);

  useEffect(() => {
    if (sweeping && sweepT >= 1) {
      setSwept(true);
      setSweeping(false);
    }
  }, [sweeping, sweepT]);

  const drag = useDragTargets({
    plane,
    targets: [{ id: 'v', at: v, disabled: sweeping }],
    onDrag: (_id, x, y) => setV([x, y]),
  });

  const resetAll = () => { setM(PRESETS.stretch.m); setV([1, 0]); setSwept(false); setSweeping(false); plane.resetView(); };
  const every = M[0][1] === 0 && M[1][0] === 0 && M[0][0] === M[1][1];
  const mvColor = aligned ? AMBER : PURPLE;
  const vColor = aligned ? AMBER : INK;

  // Points where Mv lines up with v on the sweep circle (shown once the sweep has passed them).
  const marks = eig.pairs.flatMap(p => [p.v, [-p.v[0], -p.v[1]]].map(d => {
    let ang = Math.atan2(d[1], d[0]); if (ang < 0) ang += 2 * Math.PI;
    return { d, ang, l: p.l };
  }));

  return (
    <LessonFrame
      toolbar={<LessonTopBar plane={plane} learnMode={learnMode} onToggleLearn={() => setLearnMode(m => !m)} onReset={resetAll} />}
      step={learnMode && <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={['Drag the tip of v', 'Amber = Mv is on v\'s line', 'Scroll to zoom']} />}
      panel={<>
        <PanelCard title="Does Mv stay on v's line?">
          <div className="text-sm font-mono space-y-1" style={{ color: 'var(--color-ink)' }}>
            <div>v = ({fmt(vShown[0], 2)}, {fmt(vShown[1], 2)})</div>
            <div style={{ color: mvColor }}>Mv = ({fmt(Mv[0], 2)}, {fmt(Mv[1], 2)})</div>
          </div>
          <div className="text-center py-1.5 mt-2 rounded-lg text-sm font-semibold"
            style={{ backgroundColor: aligned ? 'color-mix(in oklch, var(--color-amber) 18%, transparent)' : 'var(--color-paper)', color: aligned ? AMBER : 'var(--color-neutral)' }}>
            {aligned ? `Yes! Mv = ${fmt(lambda, 2)} · v` : nonZero ? 'No, it changed direction' : 'v is zero'}
          </div>
        </PanelCard>

        {has('sweep') && (
          <PanelCard title="Sweep">
            <button onClick={() => { setSweeping(true); setSweepRun(r => r + 1); }} disabled={sweeping}
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
              style={{ backgroundColor: PURPLE, color: 'var(--color-paper)', opacity: sweeping ? 0.6 : 1 }}>
              <RotateCw className="w-3.5 h-3.5" /> {sweeping ? 'Sweeping…' : 'Sweep v around the circle'}
            </button>
          </PanelCard>
        )}

        <PanelCard title="Matrix M">
          <MatrixInput matrix={M} onChange={setM} label="M" />
          {has('presets') && (
            <div className="flex flex-wrap gap-1 mt-2">
              {Object.entries(PRESETS).map(([k, p]) => (
                <button key={k} onClick={() => { setM(p.m); setSwept(false); }}
                  className="px-2 py-1 text-xs font-semibold rounded-md"
                  style={presetKey === k ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' } : { backgroundColor: 'var(--color-paper)', color: 'var(--color-ink-2)', border: '1px solid var(--color-rule)' }}>
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </PanelCard>

        {has('eigen') && (
          <PanelCard title="Eigenvalues">
            {every ? (
              <p className="text-sm" style={{ color: 'var(--color-ink)' }}>λ = <b style={{ color: AMBER }}>{fmt(M[0][0], 2)}</b> for every direction: this matrix only scales.</p>
            ) : eig.pairs.length ? (
              <div className="text-sm font-mono space-y-1" style={{ color: 'var(--color-ink)' }}>
                {eig.pairs.map((p, i) => (
                  <div key={i}>λ{eig.pairs.length > 1 ? (i === 0 ? '₁' : '₂') : ''} = <b style={{ color: AMBER }}>{fmt(p.l, 2)}</b> along ({fmt(p.v[0], 2)}, {fmt(p.v[1], 2)})</div>
                ))}
              </div>
            ) : (
              <p className="text-sm" style={{ color: 'var(--color-neutral)' }}>None that are real numbers: every direction turns.</p>
            )}
            {has('poly') && (
              <div className="text-sm font-mono mt-2 pt-2 border-t" style={{ color: 'var(--color-neutral)', borderColor: 'var(--color-rule)' }}>
                {polyText(eig.T, eig.D, 'λ', '²')} = 0
                {eig.disc < 0 && <div>no real number solves this</div>}
              </div>
            )}
          </PanelCard>
        )}
      </>}
    >
      <svg ref={svgRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', display: 'block', touchAction: 'none', cursor: drag.dragging ? 'grabbing' : 'default' }} {...drag.handlers}>
        <PlaneGrid plane={plane} />
        <TransformedGrid plane={plane} matrix={M} color={PURPLE} opacity={0.15} />
        <PlaneAxes plane={plane} showOriginLabel={false} />

        {has('eigen-lines') && (swept || currentStep > 2 || !learnMode) && !every && eig.pairs.map((p, i) => (
          <LineThrough key={i} plane={plane} dir={p.v} color={AMBER} opacity={0.7} dashed={false} width={3} />
        ))}

        {has('sweep') && (sweeping || swept) && (() => {
          const o = plane.toCanvas(0, 0);
          return (
            <g>
              <circle cx={o.x} cy={o.y} r={R * plane.ppu} fill="none" stroke={INK} strokeOpacity="0.35" strokeDasharray="4 4" />
              {marks.filter(mk => swept || mk.ang <= theta).map((mk, i) => {
                const s = plane.toCanvas(R * mk.d[0], R * mk.d[1]);
                return <circle key={i} cx={s.x} cy={s.y} r={6} fill={AMBER} />;
              })}
            </g>
          );
        })()}

        {nonZero && <LineThrough plane={plane} dir={vShown} color={vColor} opacity={aligned ? 0.9 : 0.45} />}
        <VectorArrow plane={plane} to={Mv} color={mvColor} width={4} label="Mv" />
        <VectorArrow plane={plane} to={vShown} color={vColor} label="v" showCoords={!sweeping} />
        {!sweeping && <DragHandle plane={plane} at={v} color={vColor} active={drag.dragging === 'v'} />}
        {aligned && (() => {
          const s = plane.toCanvas(Mv[0], Mv[1]);
          return (
            <g>
              <rect x={s.x + 10} y={s.y + 4} width="74" height="22" rx="6" fill="var(--color-paper)" stroke={AMBER} strokeWidth="1.5" />
              <text x={s.x + 47} y={s.y + 19} textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={AMBER}>λ = {fmt(lambda, 2)}</text>
            </g>
          );
        })()}
      </svg>
    </LessonFrame>
  );
}
