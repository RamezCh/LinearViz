import { useState, useEffect, useMemo, useRef } from 'react';
import { Play } from 'lucide-react';
import {
  LessonFrame, LessonTopBar, StepCard, HintBar, PanelCard, Slider, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, VectorArrow, DragHandle, TransformedGrid,
  useDragTargets, useGuidedSteps, useLessonStep, useAnimationClock, stage,
} from '../../components/Lesson';
import { Matrix } from '../../components/UI/Math';
import { fmt, mul2, apply2, nearMat } from '../../utils/format';
import { svd2, rot, jacobiSVD, rebuild } from '../../utils/svd';

const RED = 'var(--color-red)';
const BLUE = 'var(--color-accent-2)';
const GREEN = 'var(--color-emerald)';
const PURPLE = 'var(--color-sum)';
const AMBER = 'var(--color-amber)';
const A_START = [[2, 1], [0.5, 1.5]];
const N = 48;
const K_MAX = Math.floor((N * N) / (2 * N + 1)); // more layers than this would need more numbers than the picture itself

// A small grayscale picture (a face) drawn once, as rows of 0..255.
function makeImage() {
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, N, N);
  grad.addColorStop(0, '#e8e8e8'); grad.addColorStop(1, '#9a9a9a');
  g.fillStyle = grad; g.fillRect(0, 0, N, N);
  g.fillStyle = '#f5f5f5'; g.beginPath(); g.arc(24, 25, 18, 0, 2 * Math.PI); g.fill();
  g.lineWidth = 2.5; g.strokeStyle = '#202020'; g.stroke();
  g.fillStyle = '#202020';
  g.beginPath(); g.arc(17, 20, 3, 0, 2 * Math.PI); g.fill();
  g.beginPath(); g.arc(31, 20, 3, 0, 2 * Math.PI); g.fill();
  g.beginPath(); g.arc(24, 27, 10, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.fillRect(3, 44, 42, 2);
  const d = g.getImageData(0, 0, N, N).data;
  return Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => d[(i * N + j) * 4]));
}

function PixelCanvas({ rows, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !rows) return;
    const g = c.getContext('2d');
    const img = g.createImageData(N, N);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const v = Math.max(0, Math.min(255, Math.round(rows[i][j])));
      const k = (i * N + j) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, [rows]);
  return (
    <figure className="flex flex-col items-center gap-2">
      <canvas ref={ref} width={N} height={N} aria-label={label}
        style={{ width: 'min(30vw, 280px)', height: 'min(30vw, 280px)', imageRendering: 'pixelated', borderRadius: 12, border: '1px solid var(--color-rule)' }} />
      <figcaption className="text-xs font-semibold" style={{ color: 'var(--color-neutral)' }}>{label}</figcaption>
    </figure>
  );
}

const QUIZ = [
  {
    q: 'What does every $2 \\times 2$ matrix do to the unit circle?',
    options: ['Turns it into an ellipse (possibly squashed flat)', 'Keeps it a circle', 'Turns it into a square', 'Moves it away from the origin'],
    answer: 0,
    why: 'A rotation, a stretch along two axes and another rotation always turn a circle into an ellipse.',
  },
  {
    q: 'In $A = U\\Sigma V^{T}$, what do $U$ and $V^{T}$ do?',
    options: ['Rotate (or reflect) without stretching', 'Stretch along the axes', 'Move the origin', 'Nothing at all'],
    answer: 0,
    why: '$U$ and $V$ only turn or flip the plane. All of the stretching happens in $\\Sigma$.',
  },
  {
    q: 'Why does keeping only the largest singular values compress an image?',
    options: ['They carry most of the picture, so few numbers rebuild it well', 'They are the brightest pixels', 'They are always zero', 'They double the resolution'],
    answer: 0,
    why: 'Each singular value says how much one simple layer contributes. The first few layers hold the main shapes.',
  },
];

export default function SVDLesson() {
  const [A, setA] = useState(A_START);
  const [playing, setPlaying] = useState(false);
  const [playRun, setPlayRun] = useState(0);
  const [played, setPlayed] = useState(false);
  const [k, setK] = useState(K_MAX);
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [svgRef, plane] = usePlane({ extent: 4, initialZoom: 1 });
  const t = useAnimationClock(playing, 4200, playRun);

  const s = svd2(A);
  const [sig1, sig2] = s.sigma;

  // Picture and its SVD are computed once.
  const image = useMemo(() => makeImage(), []);
  const comps = useMemo(() => jacobiSVD(image), [image]);
  const approx = useMemo(() => rebuild(comps, k, N, N), [comps, k]);

  // While playing: R(theta) -> stretch -> R(phi). Otherwise show A itself.
  const s1 = stage(t, 0.03, 0.31), s2 = stage(t, 0.36, 0.64), s3 = stage(t, 0.69, 0.97);
  const shown = playing
    ? mul2(rot(s.phi * s3), mul2([[1 + (s.sx - 1) * s2, 0], [0, 1 + (s.sy - 1) * s2]], rot(s.theta * s1)))
    : A;
  const phase = playing ? (s3 > 0 ? 3 : s2 > 0 ? 2 : 1) : 0;

  // Input directions v1, v2 (perpendicular) and where the shown matrix sends them.
  const v1 = [Math.cos(s.theta), -Math.sin(s.theta)];
  const v2 = [Math.sin(s.theta), Math.cos(s.theta)];
  const Av1 = apply2(shown, v1), Av2 = apply2(shown, v2);

  const stepDefs = [
    {
      title: 'Circle to ellipse',
      concept: 'Every matrix turns the unit circle into an ellipse (or squashes it to a line). Drag the tips of the red and green columns of $A$ and watch the ellipse change.',
      action: 'Change A by dragging a column tip',
      check: (st) => !nearMat(st.A, A_START),
      mode: 'circle',
    },
    {
      title: 'Three simple moves',
      concept: 'SVD says any matrix is three simple moves: rotate, stretch along the axes, rotate again. In symbols $A = U\\Sigma V^{T}$. Press Play to watch them one at a time.',
      action: 'Press Play',
      check: (st) => st.played,
      mode: 'circle',
    },
    {
      title: 'The singular values',
      concept: `The two stretches are called singular values, $\\sigma_1$ and $\\sigma_2$ ("sigma"): the longest and shortest radius of the ellipse. Here $\\sigma_1 = ${fmt(sig1, 2)}$ and $\\sigma_2 = ${fmt(sig2, 2)}$.`,
      action: 'Make σ₂ = 0, so the ellipse collapses to a line',
      check: (st) => st.sig2 < 1e-9,
      mode: 'circle',
    },
    {
      title: 'The directions',
      concept: 'The dashed blue and amber arrows are two directions on the starting circle, at a right angle. $A$ sends them to the solid ones: the axes of the ellipse, still at a right angle, stretched by $\\sigma_1$ and $\\sigma_2$. Every matrix has such a pair.',
      inputs: true,
      action: 'Make σ₁ = σ₂, so the ellipse becomes a circle (hint: two columns at a right angle, equally long)',
      check: (st) => Math.abs(st.sig1 - st.sig2) < 1e-9 && st.sig1 > 0,
      mode: 'circle',
    },
    {
      title: 'Compression',
      concept: `An image is a grid of brightness numbers: a matrix. Keep only the $k$ biggest singular values and you keep the main shapes with far fewer numbers. With $k = ${k}$ you store ${k * (2 * N + 1)} numbers instead of ${N * N}.`,
      action: 'Drag k down to 5 or less and see what survives',
      check: (st) => st.k <= 5,
      mode: 'image',
    },
    {
      title: 'Explore',
      concept: 'Change $A$, press Play, and try to predict the ellipse before you look. Then take the quiz.',
      mode: 'circle',
    },
  ];

  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { A, played, sig1, sig2, k });
  const def = learnMode ? stepDefs[currentStep] : stepDefs[stepDefs.length - 1];

  useEffect(() => {
    setPlaying(false);
    setPlayed(false);
    if (!learnMode) return;
    if (currentStep <= 3) setA(A_START);
    if (currentStep === 4) setK(K_MAX);
  }, [currentStep, learnMode]);
  useEffect(() => {
    if (playing && t >= 1) {
      const done = setTimeout(() => setPlaying(false), 1000);
      return () => clearTimeout(done);
    }
  }, [playing, t]);

  const col1 = [A[0][0], A[1][0]], col2 = [A[0][1], A[1][1]];
  const drag = useDragTargets({
    plane,
    targets: [{ id: 'c1', at: col1, disabled: playing || def.mode !== 'circle' }, { id: 'c2', at: col2, disabled: playing || def.mode !== 'circle' }],
    onDrag: (id, x, y) => setA(m => (id === 'c1' ? [[x, m[0][1]], [y, m[1][1]]] : [[m[0][0], x], [m[1][0], y]])),
  });

  // Ideas appear on screen only once their step has introduced them.
  const showMoves = !learnMode || currentStep >= 1;
  const showSigma = !learnMode || currentStep >= 2;

  const ellipse = Array.from({ length: 97 }, (_, i) => {
    const a = (i / 96) * 2 * Math.PI;
    const p = apply2(shown, [Math.cos(a), Math.sin(a)]);
    const c = plane.toCanvas(p[0], p[1]);
    return `${c.x},${c.y}`;
  }).join(' ');

  const resetAll = () => { setA(A_START); setK(K_MAX); setPlaying(false); plane.resetView(); };
  const stageLabels = [`1. Rotate (Vᵀ)`, `2. Stretch (Σ: ${fmt(s.sx, 2)}, ${fmt(Math.abs(s.sy), 2)})`, `3. Rotate (U)`];

  return (
    <LessonFrame
      toolbar={<LessonTopBar plane={def.mode === 'circle' ? plane : null} learnMode={learnMode} onToggleLearn={() => setLearnMode(m => !m)} onReset={resetAll} />}
      step={learnMode && <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={def.mode === 'image' ? ['Drag the k slider'] : ['Drag the red and green column tips', ...(showMoves ? ['Press Play'] : []), 'Scroll to zoom']} />}
      panel={def.mode === 'image' ? <>
        <PanelCard title="Keep k singular values">
          <Slider label="k" ariaLabel="k" value={k} onChange={(v) => setK(Math.round(v))} min={1} max={K_MAX} step={1} color={PURPLE} format={(v) => `k = ${v}`} />
          <div className="text-sm font-mono mt-2 space-y-0.5" style={{ color: 'var(--color-ink)' }}>
            <div>numbers stored: <b>{k * (2 * N + 1)}</b></div>
            <div style={{ color: 'var(--color-neutral)' }}>original: {N * N} ({Math.round((100 * k * (2 * N + 1)) / (N * N))}%)</div>
          </div>
        </PanelCard>
        <PanelCard title="Biggest singular values">
          <div className="flex items-end gap-0.5 h-20" aria-label="Singular values chart">
            {comps.slice(0, 24).map((c, i) => (
              <div key={i} className="flex-1 rounded-t-sm" title={`σ${i + 1} = ${c.sigma.toFixed(0)}`}
                style={{ height: `${Math.max(2, (100 * c.sigma) / comps[0].sigma)}%`, backgroundColor: i < k ? PURPLE : 'var(--color-rule)' }} />
            ))}
          </div>
          <p className="text-sm mt-2" style={{ color: 'var(--color-neutral)' }}>The first few are far bigger than the rest: they hold most of the picture.</p>
        </PanelCard>
      </> : <>
        <PanelCard title="Matrix A">
          <div className="flex justify-center"><Matrix matrix={A} name="A" /></div>
          <div className="flex flex-wrap gap-1 mt-2 justify-center">
            {[['Start', A_START], ['Rotate', [[0, -1], [1, 0]]], ['Squash', [[1, 1], [1, 1]]], ['Flip', [[1, 0], [0, -2]]]].map(([l, m]) => (
              <button key={l} onClick={() => setA(m)} className="px-2 py-1 text-xs font-semibold rounded-md"
                style={nearMat(A, m) ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' } : { backgroundColor: 'var(--color-paper)', color: 'var(--color-ink-2)', border: '1px solid var(--color-rule)' }}>{l}</button>
            ))}
          </div>
        </PanelCard>
        {showMoves && <PanelCard title="A = U Σ Vᵀ">
          <button onClick={() => { setPlayed(true); setPlaying(true); setPlayRun(r => r + 1); }}
            className="w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
            style={{ backgroundColor: PURPLE, color: 'var(--color-paper)' }}>
            <Play className="w-3.5 h-3.5" /> Play the three moves
          </button>
          <div className="mt-2 space-y-1">
            {stageLabels.map((l, i) => (
              <div key={i} className="text-xs px-2 py-1 rounded-md font-semibold"
                style={{ backgroundColor: phase === i + 1 ? AMBER : 'var(--color-paper)', color: phase === i + 1 ? 'var(--color-paper)' : 'var(--color-neutral)' }}>{l}</div>
            ))}
          </div>
        </PanelCard>}
        {showSigma && <PanelCard title="Singular values">
          <div className="text-sm font-mono" style={{ color: 'var(--color-ink)' }}>
            σ₁ = <b>{fmt(sig1, 2)}</b> · σ₂ = <b>{fmt(sig2, 2)}</b>
          </div>
          <p className="text-sm mt-1" style={{ color: 'var(--color-neutral)' }}>Longest and shortest radius of the ellipse.{s.sy < -1e-9 ? ' A also flips the plane.' : ''}</p>
        </PanelCard>}
      </>}
    >
      {def.mode === 'image' ? (
        <div className="w-full h-full flex items-center justify-center gap-4 md:gap-8 p-4 md:p-6" style={{ backgroundColor: 'var(--color-paper)' }}>
          <PixelCanvas rows={image} label={`Original: ${N * N} numbers`} />
          <PixelCanvas rows={approx} label={`Rebuilt from k = ${k}`} />
        </div>
      ) : (
        <svg ref={svgRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', display: 'block', touchAction: 'none', cursor: drag.dragging ? 'grabbing' : 'default' }} {...drag.handlers}>
          <PlaneGrid plane={plane} />
          <TransformedGrid plane={plane} matrix={shown} color={PURPLE} opacity={0.15} />
          <PlaneAxes plane={plane} showOriginLabel={false} />
          {(() => { const o = plane.toCanvas(0, 0); return <circle cx={o.x} cy={o.y} r={plane.ppu} fill="none" stroke="var(--color-neutral)" strokeDasharray="4 4" strokeOpacity="0.6" />; })()}
          <polygon points={ellipse} fill={PURPLE} fillOpacity="0.15" stroke={PURPLE} strokeWidth="2.5" strokeLinejoin="round" />
          {def.inputs && !playing && (
            <g>
              <VectorArrow plane={plane} to={v1} color={BLUE} width={2} dashed />
              <VectorArrow plane={plane} to={v2} color={AMBER} width={2} dashed />
            </g>
          )}
          {showMoves && <VectorArrow plane={plane} to={Av1} color={BLUE} width={3} label={playing || !showSigma ? undefined : 'σ₁'} />}
          {showMoves && <VectorArrow plane={plane} to={Av2} color={AMBER} width={3} label={playing || !showSigma || sig2 < 1e-9 ? undefined : 'σ₂'} />}
          {!playing && (
            <g opacity="0.8">
              <VectorArrow plane={plane} to={col1} color={RED} width={1.5} label="col 1" />
              <VectorArrow plane={plane} to={col2} color={GREEN} width={1.5} label="col 2" />
              <DragHandle plane={plane} at={col1} color={RED} active={drag.dragging === 'c1'} />
              <DragHandle plane={plane} at={col2} color={GREEN} active={drag.dragging === 'c2'} />
            </g>
          )}
        </svg>
      )}
    </LessonFrame>
  );
}
