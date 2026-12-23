import { useState, useEffect } from 'react';
import { Plus, Edit3, Check, X, Play } from 'lucide-react';
import {
  LessonFrame, LessonTopBar, StepCard, ToggleChip, PanelCard, HintBar, Slider, ModuleQuiz,
  usePlane, PlaneGrid, PlaneAxes, Arrow, VectorArrow, DragHandle, LineThrough, WorldPolygon,
  useDragTargets, useGuidedSteps, useLessonStep, useAnimationClock, stage,
} from '../../components/Lesson';
import { fmt, par, eq, dot2, nearVec } from '../../utils/format';

const RED = 'var(--color-red)';
const GREEN = 'var(--color-emerald)';
const PURPLE = 'var(--color-sum)';
const AMBER = 'var(--color-amber)';
const INK = 'var(--color-neutral)';

const START = [
  { id: 1, name: 'a', at: [3, 2], color: RED },
  { id: 2, name: 'b', at: [1, -1], color: GREEN },
];
// Extra vectors for free exploration: next free letter, colour and a visible spot.
const EXTRA_COLORS = ['var(--color-accent-2)', 'var(--color-teal)', 'var(--color-accent-3)', 'var(--color-violet)'];
const EXTRA_SPOTS = [[-2, 2], [-3, -1], [2, -3], [0, 3]];

const QUIZ = [
  {
    q: 'How long is the vector $(3, 4)$?',
    options: ['$7$', '$5$', '$12$', '$\\sqrt{7}$'],
    answer: 1,
    why: '$\\sqrt{3^2 + 4^2} = \\sqrt{25} = 5$.',
  },
  {
    q: 'What is $(1, 2) + (3, -1)$?',
    options: ['$(4, 1)$', '$(3, -2)$', '$(4, 3)$', '$(2, 1)$'],
    answer: 0,
    why: 'Add the matching numbers: $(1 + 3,\\ 2 - 1) = (4, 1)$.',
  },
  {
    q: 'Two non-zero vectors have a dot product of $0$. What does that tell you?',
    options: ['They point the same way', 'They are perpendicular', 'They have the same length', 'One of them is zero'],
    answer: 1,
    why: 'The dot product is 0 exactly when the angle between them is $90^\\circ$.',
  },
];

const len = (v) => Math.hypot(v[0], v[1]);
const angleBetween = (u, v) => Math.acos(Math.max(-1, Math.min(1, dot2(u, v) / (len(u) * len(v))))) * 180 / Math.PI;
const col = (x, y) => `\\begin{pmatrix} ${x} \\\\ ${y} \\end{pmatrix}`;

export default function VectorsModule() {
  const [vectors, setVectors] = useState(START);
  const [ticked, setTicked] = useState([1, 2]); // which vectors are added together
  const [c, setC] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [playRun, setPlayRun] = useState(0);
  const [renaming, setRenaming] = useState(null); // { id, text }
  const [showSum, setShowSum] = useState(true);
  const [showAngle, setShowAngle] = useState(true);
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [svgRef, plane] = usePlane({ extent: 6, initialZoom: 1.1 });
  const t = useAnimationClock(playing, 3200, playRun);

  const A = vectors[0];
  const B = vectors[1];
  const [ax, ay] = A.at;
  const [bx, by] = B.at;
  const an = A.name;
  const bn = B.name;
  const sumAB = [ax + bx, ay + by];
  const dotAB = dot2(A.at, B.at);
  const root = `\\sqrt{${par(ax)}^2 + ${par(ay)}^2} ${eq(len(A.at)).replace('≈', '\\approx')}`;

  const stepDefs = [
    {
      title: 'What is a vector?',
      concept: 'A vector is an arrow. It has a length and a direction. Here every arrow starts at the origin: the ringed dot $(0, 0)$ where the two axes cross.',
      action: `Grab the round handle at the tip of ${an} and drag it somewhere new`,
      check: (s, e) => !nearVec(s.a, e.a),
      layers: [],
    },
    {
      title: 'Reading the numbers',
      concept: `Two numbers describe the arrow. $${an} = ${col(fmt(ax), fmt(ay))}$ means: ${fmt(Math.abs(ax))} ${ax >= 0 ? 'right' : 'left'}, then ${fmt(Math.abs(ay))} ${ay >= 0 ? 'up' : 'down'}. A minus sign means left or down.`,
      action: 'Make both numbers negative (point left and down)',
      check: (s) => s.a[0] < 0 && s.a[1] < 0,
      layers: ['parts'],
    },
    {
      title: 'How long is it?',
      concept: `The two parts and the arrow form a right triangle, so Pythagoras gives the length. It is written with double bars: $\\|${an}\\| = ${root}$.`,
      action: `Make ${an} exactly 5 long (hint: 3 across and 4 up)`,
      check: (s) => Math.abs(len(s.a) - 5) < 1e-9,
      layers: ['length'],
    },
    {
      title: 'Scaling a vector',
      concept: `Multiply both numbers by the same number $c$ and the arrow stretches or shrinks: $${fmt(c)} \\cdot ${col(fmt(ax), fmt(ay))} = ${col(fmt(c * ax), fmt(c * ay))}$. If $c$ is negative, the arrow flips to the other side.`,
      action: 'Move the slider to c = −1 and watch the amber arrow flip',
      check: (s) => s.c === -1,
      layers: ['scale'],
      setup: () => { setC(2); if (len(A.at) === 0) setAt(1, [3, 2]); },
    },
    {
      title: 'Adding: tip to tail',
      concept: `Adding means walking both arrows, one after the other. Slide $${bn}$ to the tip of $${an}$: the purple arrow from start to finish is $${an} + ${bn}$.`,
      action: `Drag ${bn} and watch ${an} + ${bn} follow`,
      check: (s, e) => !nearVec(s.b, e.b),
      layers: ['b', 'sum'],
      setup: () => play(),
    },
    {
      title: 'Adding with numbers',
      concept: `On paper, add the matching numbers: $${col(fmt(ax), fmt(ay))} + ${col(fmt(bx), fmt(by))} = ${col(fmt(sumAB[0]), fmt(sumAB[1]))}$.`,
      action: `Drag ${bn} so that ${an} + ${bn} ends exactly at the origin`,
      check: (s) => len(s.a) > 0 && len(s.b) > 0 && s.a[0] + s.b[0] === 0 && s.a[1] + s.b[1] === 0,
      layers: ['b', 'sum'],
      setup: () => { if (len(A.at) === 0 || len(sumAB) === 0) { setAt(1, [3, 2]); setAt(2, [1, -1]); } },
    },
    {
      title: 'The dot product',
      concept: `The dot product turns two vectors into one number: multiply the matching parts, then add. $${an} \\cdot ${bn} = ${par(ax)} \\cdot ${par(bx)} + ${par(ay)} \\cdot ${par(by)} = ${fmt(dotAB, 2)}$. It is 0 exactly when the arrows meet at a right angle.`,
      action: 'Make a right angle, so the dot product is 0',
      check: (s) => len(s.a) > 0 && len(s.b) > 0 && dot2(s.a, s.b) === 0,
      layers: ['b', 'dot'],
      setup: () => { setAt(1, [3, 2]); setAt(2, [2, -1]); },
    },
    {
      title: 'What the number means',
      concept: `Shine a light straight onto the line through $${bn}$: $${an}$ casts the amber shadow. The dot product is positive if the shadow points the same way as $${bn}$, negative if it points the other way, and 0 if there is no shadow.`,
      action: 'Make the shadow point the opposite way (a negative dot product)',
      check: (s) => len(s.b) > 0 && dot2(s.a, s.b) < 0,
      layers: ['b', 'dot', 'shadow'],
      setup: () => { setAt(1, [2, 3]); setAt(2, [3, 1]); },
    },
    {
      title: 'Explore freely',
      concept: 'Add more vectors, rename them with the pencil, and tick the ones you want to add together. When you are ready, take the quiz.',
      layers: ['b', 'sum', 'dot', 'list'],
      setup: () => { setTicked([1, 2]); if (len(A.at) === 0 || len(B.at) === 0) setVectors(START); },
    },
  ];

  const [currentStep, setCurrentStep] = useLessonStep(stepDefs.length);
  const steps = useGuidedSteps(stepDefs, currentStep, { a: A.at, b: B.at, c });
  const def = learnMode ? stepDefs[currentStep] : stepDefs[stepDefs.length - 1];
  const has = (l) => def.layers.includes(l);
  const free = has('list');

  function setAt(id, at) { setVectors(vs => vs.map(v => (v.id === id ? { ...v, at } : v))); }
  function play() { setPlaying(true); setPlayRun(r => r + 1); }

  useEffect(() => {
    setPlaying(false);
    if (learnMode) stepDefs[currentStep].setup?.();
    // Only when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, learnMode]);
  useEffect(() => {
    if (!playing || t < 1) return;
    const done = setTimeout(() => setPlaying(false), 700);
    return () => clearTimeout(done);
  }, [playing, t]);

  const visible = free ? vectors : has('b') ? vectors.slice(0, 2) : vectors.slice(0, 1);
  const adding = free ? vectors.filter(v => ticked.includes(v.id)) : vectors.slice(0, 2);
  const sum = adding.reduce((s, v) => [s[0] + v.at[0], s[1] + v.at[1]], [0, 0]);
  const sumName = adding.map(v => v.name).join(' + ');
  const sumLabel = adding.length > 3 ? 'sum' : sumName;
  const sumOn = has('sum') && (!free || showSum) && adding.length >= 2;
  const angleOn = has('dot') && (!free || showAngle) && len(A.at) > 0 && len(B.at) > 0;
  const angle = angleOn ? angleBetween(A.at, B.at) : 0;

  const drag = useDragTargets({
    plane,
    targets: visible.map(v => ({ id: v.id, at: v.at })),
    onDrag: (id, x, y) => { setPlaying(false); setAt(id, [x, y]); },
  });

  const addVector = () => {
    const k = vectors.length - 2;
    if (k >= EXTRA_SPOTS.length) return;
    const used = vectors.map(v => v.name);
    const name = 'cdefghijk'.split('').find(l => !used.includes(l));
    const color = EXTRA_COLORS.find(x => !vectors.some(v => v.color === x));
    const at = EXTRA_SPOTS.find(p => !vectors.some(v => nearVec(v.at, p))) ?? [1, 3];
    const id = Math.max(...vectors.map(v => v.id)) + 1;
    setVectors([...vectors, { id, name, at, color }]);
    setTicked([...ticked, id]);
  };
  const removeVector = (id) => {
    setVectors(vectors.filter(v => v.id !== id));
    setTicked(ticked.filter(x => x !== id));
  };
  const saveName = () => {
    const name = renaming.text.trim();
    if (/^[a-z]\d?$/i.test(name) && !vectors.some(v => v.id !== renaming.id && v.name === name)) {
      setVectors(vectors.map(v => (v.id === renaming.id ? { ...v, name } : v)));
    }
    setRenaming(null);
  };
  const resetAll = () => {
    setVectors(START); setTicked([1, 2]); setC(2); setPlaying(false); setShowSum(true); setShowAngle(true); plane.resetView();
  };

  // Shadow of a on the line through b.
  const bb = dot2(B.at, B.at);
  const k = bb > 0 ? dotAB / bb : 0;
  const foot = [k * bx, k * by];
  const px = (p) => plane.toCanvas(p[0], p[1]);
  const text = (p, dx, dy, color, s, anchor = 'middle') => (
    <text x={p.x + dx} y={p.y + dy} textAnchor={anchor} dominantBaseline="middle" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)"
      fill={color} stroke="var(--color-paper)" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" pointerEvents="none">{s}</text>
  );

  // The x and y parts of a as a right triangle.
  const triangle = () => {
    if (len(A.at) === 0) return null;
    const o = px([0, 0]), corner = px([ax, 0]), tip = px(A.at);
    const sx = ax >= 0 ? -10 : 10, sy = ay >= 0 ? -10 : 10;
    const mid = { x: (o.x + tip.x) / 2, y: (o.y + tip.y) / 2 };
    const L = Math.hypot(tip.x - o.x, tip.y - o.y);
    let n = [-(tip.y - o.y) / L, (tip.x - o.x) / L];
    if (n[0] * (corner.x - mid.x) + n[1] * (corner.y - mid.y) > 0) n = [-n[0], -n[1]];
    return (
      <g>
        <line x1={o.x} y1={o.y} x2={corner.x} y2={corner.y} stroke={INK} strokeWidth="2.5" strokeDasharray="6 4" />
        <line x1={corner.x} y1={corner.y} x2={tip.x} y2={tip.y} stroke={INK} strokeWidth="2.5" strokeDasharray="6 4" />
        {ax !== 0 && ay !== 0 && <path d={`M ${corner.x + sx} ${corner.y} v ${sy} h ${-sx}`} fill="none" stroke={INK} strokeWidth="1.5" />}
        {ax !== 0 && text({ x: (o.x + corner.x) / 2, y: corner.y }, 0, ay >= 0 ? 16 : -16, INK, `${fmt(Math.abs(ax))} ${ax >= 0 ? 'right' : 'left'}`)}
        {ay !== 0 && text({ x: corner.x, y: (corner.y + tip.y) / 2 }, ax >= 0 ? 10 : -10, 0, INK, `${fmt(Math.abs(ay))} ${ay >= 0 ? 'up' : 'down'}`, ax >= 0 ? 'start' : 'end')}
        {has('length') && text(mid, n[0] * 22, n[1] * 22, RED, `length ${eq(len(A.at))}`, n[0] < -0.2 ? 'end' : n[0] > 0.2 ? 'start' : 'middle')}
      </g>
    );
  };

  // The angle between a and b.
  const arc = () => {
    if (!angleOn || angle < 2) return null;
    const a1 = Math.atan2(ay, ax);
    let d = Math.atan2(by, bx) - a1;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    const o = px([0, 0]);
    const r = plane.ppu * 0.7;
    const at = (q, rr) => ({ x: o.x + rr * Math.cos(q), y: o.y - rr * Math.sin(q) });
    if (dotAB === 0) {
      const u = at(a1, 18), v = at(a1 + d, 18);
      return <path d={`M ${u.x} ${u.y} L ${u.x + v.x - o.x} ${u.y + v.y - o.y} L ${v.x} ${v.y}`} fill="none" stroke={GREEN} strokeWidth="2.5" />;
    }
    const p1 = at(a1, r), p2 = at(a1 + d, r);
    return (
      <g>
        <path d={`M ${p1.x} ${p1.y} A ${r} ${r} 0 0 ${d > 0 ? 0 : 1} ${p2.x} ${p2.y}`} fill="none" stroke={INK} strokeWidth="2" />
        {!has('shadow') && text(at(a1 + d / 2, r + 20), 0, 0, INK, `${Math.round(angle)}°`)}
      </g>
    );
  };

  // Tip-to-tail: b slides to the tip of a, then the sum arrow grows.
  const sumPicture = () => {
    if (!sumOn) return null;
    const v1 = adding[0].at, v2 = adding[1].at;
    if (playing && adding.length === 2) {
      const s = stage(t, 0.05, 0.45), g = stage(t, 0.55, 0.95);
      const tail = [v1[0] * s, v1[1] * s];
      return (
        <g>
          <Arrow from={px(tail)} to={px([tail[0] + v2[0], tail[1] + v2[1]])} color={adding[1].color} dashed />
          {g > 0 && <VectorArrow plane={plane} to={[sum[0] * g, sum[1] * g]} color={PURPLE} width={4.5} label={g >= 1 ? sumName : undefined} />}
        </g>
      );
    }
    let at = adding[0].at;
    const chain = adding.slice(1).map(v => {
      const from = at;
      at = [at[0] + v.at[0], at[1] + v.at[1]];
      return <Arrow key={v.id} from={px(from)} to={px(at)} color={v.color} width={2} dashed />;
    });
    return (
      <g>
        {adding.length === 2 && <WorldPolygon plane={plane} points={[[0, 0], v1, sum, v2]} fill={PURPLE} stroke="none" fillOpacity={0.07} />}
        {chain}
        <VectorArrow plane={plane} to={sum} color={PURPLE} width={4.5} label={sumLabel} />
      </g>
    );
  };

  const xy = (v) => `(${fmt(v[0])}, ${fmt(v[1])})`;
  const smallBtn = 'p-1 rounded-md';

  return (
    <LessonFrame
      toolbar={(
        <LessonTopBar plane={plane} learnMode={learnMode} onToggleLearn={() => setLearnMode(m => !m)} onReset={resetAll}>
          {free && <ToggleChip active={showSum} onClick={() => setShowSum(s => !s)}>Sum</ToggleChip>}
          {free && <ToggleChip active={showAngle} onClick={() => setShowAngle(s => !s)}>Angle</ToggleChip>}
        </LessonTopBar>
      )}
      step={learnMode && <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />}
      overlay={quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
      hints={<HintBar hints={['Drag the round handles', 'Scroll to zoom', 'Alt+drag to move the view']} />}
      panel={<>
        {has('scale') && (
          <PanelCard title={`Scale ${an} by c`}>
            <Slider label="c" ariaLabel="Scale factor c" value={c} onChange={setC} min={-2} max={3} color={AMBER} format={fmt} />
            <p className="text-sm font-mono text-center mt-2" style={{ color: 'var(--color-ink)' }}>
              {fmt(c)}·{an} = <b style={{ color: AMBER }}>{xy([c * ax, c * ay])}</b>
            </p>
          </PanelCard>
        )}

        <PanelCard title={free ? 'Vectors' : visible.length > 1 ? 'The two vectors' : 'The vector'}>
          <div className="space-y-1.5">
            {visible.map(v => (
              <div key={v.id} className="flex items-center gap-2 text-sm font-mono" style={{ color: 'var(--color-ink)' }}>
                {free && (
                  <input type="checkbox" checked={ticked.includes(v.id)} aria-label={`Add ${v.name} to the sum`} title="Include in the sum"
                    onChange={() => setTicked(ticked.includes(v.id) ? ticked.filter(x => x !== v.id) : [...ticked, v.id])} />
                )}
                {renaming?.id === v.id ? (
                  <>
                    <input type="text" value={renaming.text} autoFocus maxLength={2} aria-label="New name"
                      onChange={e => setRenaming({ ...renaming, text: e.target.value })}
                      onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setRenaming(null); }}
                      className="lesson-number w-12 px-1 py-0.5 text-center rounded" style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)' }} />
                    <button onClick={saveName} className={smallBtn} aria-label="Save name" style={{ color: GREEN }}><Check className="w-4 h-4" /></button>
                  </>
                ) : <b style={{ color: v.color }}>{v.name}</b>}
                <span className="flex-1">= {xy(v.at)}</span>
                {free && !renaming && (
                  <button onClick={() => setRenaming({ id: v.id, text: v.name })} className={smallBtn} aria-label={`Rename ${v.name}`} title="Rename" style={{ color: 'var(--color-muted)' }}><Edit3 className="w-3.5 h-3.5" /></button>
                )}
                {free && v.id > 2 && (
                  <button onClick={() => removeVector(v.id)} className={smallBtn} aria-label={`Delete ${v.name}`} title="Delete" style={{ color: RED }}><X className="w-3.5 h-3.5" /></button>
                )}
              </div>
            ))}
          </div>
          {free && vectors.length - 2 < EXTRA_SPOTS.length && (
            <button onClick={addVector} title="Add Vector" className="w-full mt-3 px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
              style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}>
              <Plus className="w-3.5 h-3.5" /> Add a vector
            </button>
          )}
        </PanelCard>

        {has('length') && (
          <PanelCard title="Length">
            <div className="text-sm font-mono space-y-1" style={{ color: 'var(--color-ink)' }}>
              <div>{par(ax)}² + {par(ay)}² = {fmt(ax * ax + ay * ay, 2)}</div>
              <div>√{fmt(ax * ax + ay * ay, 2)} <b style={{ color: RED }}>{eq(len(A.at))}</b></div>
            </div>
          </PanelCard>
        )}

        {sumOn && (
          <PanelCard title={sumName}>
            <div className="text-sm font-mono space-y-1" style={{ color: 'var(--color-ink)' }}>
              {[0, 1].map(i => (
                <div key={i}>
                  {i === 0 ? 'x: ' : 'y: '}
                  {adding.map((v, j) => <span key={v.id}>{j > 0 && ' + '}<span style={{ color: v.color }}>{j > 0 ? par(v.at[i]) : fmt(v.at[i])}</span></span>)}
                  {' = '}<b style={{ color: PURPLE }}>{fmt(sum[i])}</b>
                </div>
              ))}
            </div>
            {adding.length === 2 && (
              <button onClick={play} className="w-full mt-3 px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                style={{ backgroundColor: PURPLE, color: 'var(--color-paper)' }}>
                <Play className="w-3.5 h-3.5" /> Play: tip to tail
              </button>
            )}
          </PanelCard>
        )}

        {has('dot') && (
          <PanelCard title={`Dot product ${an} · ${bn}`}>
            <div className="text-sm font-mono" style={{ color: 'var(--color-ink)' }}>
              <span style={{ color: RED }}>{par(ax)}</span>·<span style={{ color: GREEN }}>{par(bx)}</span> + <span style={{ color: RED }}>{par(ay)}</span>·<span style={{ color: GREEN }}>{par(by)}</span> = <b>{fmt(dotAB, 2)}</b>
            </div>
            <p className="text-sm mt-2" style={{ color: 'var(--color-ink-2)' }}>
              {bb === 0 || len(A.at) === 0 ? 'One arrow has no length, so there is no angle.'
                : dotAB === 0 ? 'Zero: a right angle (90°).'
                : dotAB > 0 ? 'Positive: less than 90° apart, roughly the same direction.'
                : 'Negative: more than 90° apart, roughly opposite directions.'}
            </p>
          </PanelCard>
        )}
      </>}
    >
      <svg ref={svgRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', display: 'block', touchAction: 'none', cursor: drag.dragging ? 'grabbing' : 'default' }} {...drag.handlers}>
        <PlaneGrid plane={plane} />
        <PlaneAxes plane={plane} showOriginLabel={currentStep === 0 && learnMode} />
        {(has('parts') || has('length')) && triangle()}
        {has('shadow') && bb > 0 && (
          <g>
            <LineThrough plane={plane} dir={B.at} color={GREEN} />
            <line x1={px(A.at).x} y1={px(A.at).y} x2={px(foot).x} y2={px(foot).y} stroke={INK} strokeWidth="1.5" strokeDasharray="5 4" />
          </g>
        )}
        {sumPicture()}
        {arc()}
        {visible.map(v => <VectorArrow key={v.id} plane={plane} to={v.at} color={v.color} width={3.5} label={v.name} showCoords />)}
        {has('shadow') && bb > 0 && Math.abs(k) > 1e-9 && (
          <g>
            <line x1={px([0, 0]).x} y1={px([0, 0]).y} x2={px(foot).x} y2={px(foot).y} stroke={AMBER} strokeWidth="7" strokeLinecap="round" strokeOpacity="0.85" />
            {text(px([foot[0] / 2, foot[1] / 2]), 0, 20, AMBER, 'shadow')}
          </g>
        )}
        {has('scale') && <VectorArrow plane={plane} to={[c * ax, c * ay]} color={AMBER} width={4} dashed label={`${fmt(c)}·${an}`} labelOffset={[12, 20]} />}
        {visible.map(v => <DragHandle key={v.id} plane={plane} at={v.at} color={v.color} active={drag.dragging === v.id} />)}
      </svg>
    </LessonFrame>
  );
}
