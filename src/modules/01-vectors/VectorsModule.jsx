/* Hallmark · module: Vectors · theme: Plume · layout refinement
 * Uses design system tokens (paper, ink, muted, accent) throughout.
 */
import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Plus, Trash2, ZoomIn, ZoomOut, RotateCcw, Move, Edit3, Check, X } from 'lucide-react';
import { magnitude, dotProduct, angleBetween } from '../../utils/linalg';
import { VectorDisplay } from '../../components/UI/Math';
import {
  StepCard, IconButton, ToggleChip, PanelTitle, HintBar,
  LessonToolbar, ToolbarSpacer, ToolbarReadout,
  usePlane, PlaneGrid, PlaneAxes, Arrow,
  useGuidedSteps, useAnimationClock, stage, ModuleQuiz,
} from '../../components/Lesson';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;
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

const GRID_EXTENT = 6;
const INITIAL_A = [3, 2];
const INITIAL_B = [1, -1];
const AMBER = 'oklch(65% 0.100 70)';

// Layers that are on by default (free mode) and that a lesson step can switch off.
const DEFAULT_LAYERS = ['b', 'sum', 'angle', 'panel-add', 'panel-dot', 'add'];

// Show whole numbers without decimals, others with one decimal.
const fmt = (n) => (Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : n.toFixed(1));

export default function VectorsModule() {
  const [vectors, setVectors] = useState([
    { id: 1, name: 'a', coords: [3, 2], color: 'oklch(52% 0.160 25)' },
    { id: 2, name: 'b', coords: [1, -1], color: 'oklch(52% 0.160 155)' },
  ]);
  const [selectedId, setSelectedId] = useState(1);
  const [currentStep, setCurrentStep] = useState(0);
  const [showSum, setShowSum] = useState(true);
  const [showAngle, setShowAngle] = useState(true);
  const [learnMode, setLearnMode] = useState(true);
  const [quizOpen, setQuizOpen] = useState(false);
  const [dragging, setDragging] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [sumIds, setSumIds] = useState([1, 2]);
  const [showSumAnimation, setShowSumAnimation] = useState(false);
  const [sumReplay, setSumReplay] = useState(0);
  const [scalarC, setScalarC] = useState(2);
  const [showDotProductViz, setShowDotProductViz] = useState(false);
  const [canvasRef, plane] = usePlane({ extent: GRID_EXTENT, initialZoom: 1.2, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM });
  const { toCanvas, fromCanvas, zoom, setZoom, setPan, zoomIn, zoomOut } = plane;
  const svgSize = plane.size;
  const pixelsPerUnit = plane.ppu;

  // Tip-to-tail animation: 0 -> 1 over 3.2 s, then the static sum view returns.
  const sumT = useAnimationClock(showSumAnimation, 3200, sumReplay);
  useEffect(() => {
    if (!showSumAnimation || sumT < 1) return;
    const done = setTimeout(() => {
      setShowSumAnimation(false);
      setShowSum(true);
      setShowAngle(true);
    }, 900);
    return () => clearTimeout(done);
  }, [showSumAnimation, sumT]);

  const playSumAnimation = () => {
    setShowSum(false);
    setShowAngle(false);
    setShowSumAnimation(true);
    setSumReplay(r => r + 1);
  };

  const selectedVec = useMemo(() => vectors.find(v => v.id === selectedId) || null, [vectors, selectedId]);


  const addVector = () => {
    const id = Date.now();
    const letters = ['c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'];
    const blockedColors = [
      'oklch(52% 0.160 25)',   // red (a)
      'oklch(52% 0.160 155)',  // green (b)
      'oklch(58% 0.130 300)',  // purple (sum)
      'oklch(58% 0.120 300)',  // dark purple (sum dark)
    ];
    const availableColors = [
      'oklch(52% 0.160 195)',  // blue
      'oklch(52% 0.160 250)',  // violet
      'oklch(62% 0.140 290)',  // light violet
      'oklch(65% 0.120 70)',   // amber
      'oklch(58% 0.160 220)',  // cyan
      'oklch(52% 0.140 155)',  // emerald
      'oklch(70% 0.100 150)',  // light green
      'oklch(72% 0.130 235)',  // light blue
    ];
    const usedColors = vectors.map(v => v.color);
    const unusedColors = availableColors.filter(c => !usedColors.includes(c));
    const name = letters[vectors.length] || `v${vectors.length + 1}`;
    const color = unusedColors.length > 0 
      ? unusedColors[0] 
      : availableColors[vectors.length % availableColors.length];
    setVectors(prev => [...prev, {
      id,
      name,
      coords: [Math.round((Math.random() * 6 - 3) * 2) / 2, Math.round((Math.random() * 6 - 3) * 2) / 2],
      color,
    }]);
    setSelectedId(id);
  };

  const deleteVector = (id) => {
    if (vectors.length <= 1) return;
    setVectors(prev => prev.filter(v => v.id !== id));
    if (selectedId === id) setSelectedId(vectors.find(v => v.id !== id)?.id || null);
  };

  const startEditing = (vec) => {
    setEditingId(vec.id);
    setEditName(vec.name);
  };

  const saveEdit = () => {
    if (editName && editName.trim() && editName.length <= 2) {
      setVectors(prev => prev.map(v => v.id === editingId ? { ...v, name: editName.trim() } : v));
    }
    setEditingId(null);
  };

  const resetAll = () => {
    setVectors([
      { id: 1, name: 'a', coords: [3, 2], color: 'oklch(52% 0.160 25)' },
      { id: 2, name: 'b', coords: [1, -1], color: 'oklch(52% 0.160 155)' },
    ]);
    setSelectedId(1);
    setSumIds([1, 2]);
    setZoom(1.2);
    setPan({ x: 0, y: 0 });
  };

  // Sync sumIds when vectors are deleted
  useEffect(() => {
    if (vectors.length === 0) return;
    
    // Ensure sumIds only contains existing vectors
    setSumIds(prev => {
      const filtered = prev.filter(id => vectors.some(v => v.id === id));
      if (filtered.length === 0 && vectors.length > 0) {
        return vectors.slice(0, Math.min(2, vectors.length)).map(v => v.id);
      }
      return filtered;
    });
  }, [vectors]);

  const v1 = useMemo(() => {
    if (sumIds.length === 0) return vectors[0] || null;
    return vectors.find(v => v.id === sumIds[0]) || vectors[0] || null;
  }, [vectors, sumIds]);
  
  const v2 = useMemo(() => {
    if (sumIds.length < 2) return vectors[1] || vectors[0] || null;
    return vectors.find(v => v.id === sumIds[1]) || vectors[1] || v1 || null;
  }, [vectors, sumIds, v1]);

  const activeSumVectors = useMemo(() => vectors.filter(v => sumIds.includes(v.id)), [vectors, sumIds]);

  const sumVec = useMemo(() => {
    if (activeSumVectors.length === 0) return null;
    const coords = activeSumVectors.reduce((acc, v) => [acc[0] + v.coords[0], acc[1] + v.coords[1]], [0, 0]);
    return { name: 'Σ', coords, color: 'var(--color-sum)' };
  }, [activeSumVectors]);

  const dotProd = useMemo(() => {
    if (!v1 || !v2) return 0;
    return dotProduct(v1.coords, v2.coords);
  }, [v1, v2]);

  const angle = useMemo(() => {
    if (!v1 || !v2) return 0;
    return angleBetween(v1.coords, v2.coords);
  }, [v1, v2]);

  const mag1 = v1 ? magnitude(v1.coords) : 0;
  const mag2 = v2 ? magnitude(v2.coords) : 0;

  // ── Guided lesson ──
  const vecA = vectors[0];
  const vecB = vectors[1] || { name: 'b', coords: [0, 0] };
  const [ax, ay] = vecA.coords;
  const [bx, by] = vecB.coords;
  const an = vecA.name;
  const bn = vecB.name;
  const sumAB = [ax + bx, ay + by];
  const dotAB = ax * bx + ay * by;
  const magA = magnitude(vecA.coords);

  const stepDefs = [
    {
      title: 'What is a vector?',
      concept: 'A vector is an arrow that starts at the origin $(0, 0)$, the ringed dot where the two axes cross. It has a length and a direction.',
      action: `Drag the tip of ${an} to a new spot`,
      check: (c) => c.ax !== INITIAL_A[0] || c.ay !== INITIAL_A[1],
      layers: [],
    },
    {
      title: 'Reading the numbers',
      concept: `$${an} = \\begin{pmatrix} ${fmt(ax)} \\\\ ${fmt(ay)} \\end{pmatrix}$ means ${fmt(Math.abs(ax))} steps ${ax >= 0 ? 'right' : 'left'}, then ${fmt(Math.abs(ay))} steps ${ay >= 0 ? 'up' : 'down'}. The dashed lines show the two parts. A negative number means left or down.`,
      action: 'Make both numbers negative (point left and down)',
      check: (c) => c.ax < 0 && c.ay < 0,
      layers: ['components'],
    },
    {
      title: 'How long is it?',
      concept: `The two parts and the arrow form a right triangle, so Pythagoras gives the length: $\\|${an}\\| = \\sqrt{${fmt(ax)}^2 + ${fmt(ay)}^2} \\approx ${magA.toFixed(2)}$.`,
      action: `Make ${an} exactly 5 long (try 3 across and 4 up)`,
      check: (c) => Math.abs(c.magA - 5) < 1e-9,
      layers: ['magnitude'],
    },
    {
      title: 'Scaling a vector',
      concept: `Multiplying by a number $c$ stretches the arrow: $${fmt(scalarC)}\\,${an} = \\begin{pmatrix} ${fmt(scalarC * ax)} \\\\ ${fmt(scalarC * ay)} \\end{pmatrix}$. Each part is multiplied by $c$. A negative $c$ flips the arrow around.`,
      action: 'Use the slider to set c to −1 and flip the arrow',
      check: (c) => c.scalarC === -1,
      layers: ['scalar'],
    },
    {
      title: 'Adding: tip to tail',
      concept: `To add $${bn}$ to $${an}$, slide $${bn}$ so its tail sits on the tip of $${an}$. The purple arrow from the origin to where you end up is $${an} + ${bn}$. Press Sum Anim to replay.`,
      action: `Drag ${bn} and watch ${an} + ${bn} follow`,
      check: (c) => c.bx !== INITIAL_B[0] || c.by !== INITIAL_B[1],
      layers: ['b', 'sum', 'panel-add'],
      autoplay: true,
    },
    {
      title: 'Adding with numbers',
      concept: `On paper, add the matching numbers: $${an} + ${bn} = \\begin{pmatrix} ${fmt(ax)} + ${fmt(bx)} \\\\ ${fmt(ay)} + ${fmt(by)} \\end{pmatrix} = \\begin{pmatrix} ${fmt(sumAB[0])} \\\\ ${fmt(sumAB[1])} \\end{pmatrix}$.`,
      action: `Make ${an} + ${bn} land exactly on the origin`,
      check: (c) => c.sumAB[0] === 0 && c.sumAB[1] === 0 && c.magA > 0,
      layers: ['b', 'sum', 'panel-add'],
    },
    {
      title: 'The dot product',
      concept: `The dot product turns two vectors into one number: multiply the matching parts, then add. $${an} \\cdot ${bn} = ${fmt(ax)} \\times ${fmt(bx)} + ${fmt(ay)} \\times ${fmt(by)} = ${fmt(dotAB)}$.`,
      action: 'Make the dot product exactly 0',
      check: (c) => c.dotAB === 0 && c.magA > 0 && c.magB > 0,
      layers: ['b', 'angle', 'panel-dot'],
    },
    {
      title: 'What the number means',
      concept: `Shine a light straight down onto the line through $${bn}$: $${an}$ casts the amber shadow. The dot product is the length of $${bn}$ times the shadow's length. It is positive when the shadow points along $${bn}$, negative when it points back, and 0 at a right angle.`,
      action: 'Make the shadow point backwards (a negative dot product)',
      check: (c) => c.dotAB < 0,
      layers: ['b', 'angle', 'shadow', 'panel-dot'],
    },
    {
      title: 'Explore freely',
      concept: 'Everything is switched on now. Add vectors with +, tick the ones to add together, rename them with the pencil, and drag them around.',
      action: 'Add a third vector with the + button',
      check: (c) => c.count >= 3,
      layers: DEFAULT_LAYERS,
    },
  ];

  const steps = useGuidedSteps(stepDefs, currentStep, {
    ax, ay, bx, by, sumAB, dotAB, magA,
    magB: magnitude(vecB.coords), scalarC, count: vectors.length,
  });

  // Which layers are visible: the current step decides in Learn mode; everything default otherwise.
  const stepLayers = learnMode ? new Set(stepDefs[currentStep].layers) : null;
  const has = (layer) => (stepLayers ? stepLayers.has(layer) : DEFAULT_LAYERS.includes(layer));
  // Teaching overlays only appear in the step that introduces them.
  const only = (layer) => Boolean(stepLayers?.has(layer));
  const showSumEff = showSum && has('sum') && has('b');
  const showAngleEff = showAngle && has('angle') && has('b');
  const visibleVectors = has('b') ? vectors : vectors.slice(0, 1);

  // Entering a step: reset the view it needs.
  useEffect(() => {
    if (!learnMode) return;
    const def = stepDefs[currentStep];
    const needsB = def.layers.includes('b');
    if (needsB) {
      setVectors(prev => (prev.length >= 2 ? prev : [...prev, { id: 2, name: 'b', coords: [...INITIAL_B], color: 'oklch(52% 0.160 155)' }]));
      setSumIds(prev => (prev.length >= 2 ? prev : [vectors[0].id, vectors[1]?.id ?? 2]));
    } else {
      setSelectedId(vectors[0].id);
    }
    if (def.autoplay) {
      playSumAnimation();
    } else {
      setShowSumAnimation(false);
      setShowSum(true);
      setShowAngle(true);
    }
    // Only re-run when the step changes, not on every drag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, learnMode]);

  const handleWheel = plane.onWheel;

  const handleMouseDown = (e) => {
    if (plane.startPan(e)) return;
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const world = fromCanvas(cx, cy);
    const hitRadius = 1.5 / zoom + 0.5;
    let closest = null;
    let minDist = Infinity;
    visibleVectors.forEach(v => {
      const dist = Math.hypot(world.x - v.coords[0], world.y - v.coords[1]);
      if (dist < minDist && dist < hitRadius) {
        minDist = dist;
        closest = v.id;
      }
    });
    setSelectedId(closest ?? selectedId);
    if (closest !== null) {
      setDragging(closest);
    }
  };

  const handleMouseMove = (e) => {
    if (plane.movePan(e)) return;
    if (!dragging || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const world = fromCanvas(cx, cy);
    setVectors(prev => prev.map(v =>
      v.id === dragging
        ? { ...v, coords: [Math.round(world.x * 2) / 2, Math.round(world.y * 2) / 2] }
        : v
    ));
  };

  const handleMouseUp = () => {
    plane.endPan();
    setDragging(null);
  };

  // ── Rendering helpers ──

  const renderArrow = (from, to, color, width = 3, dashed = false) => (
    <Arrow from={from} to={to} color={color} width={width} dashed={dashed} />
  );

  // Tip-to-tail animation: a copy of the second vector slides from the origin
  // to the first vector's tip, then the sum arrow grows from the origin.
  const renderSumAnimation = () => {
    if (!showSumAnimation || activeSumVectors.length < 2 || !v1 || !v2) return null;
    const slide = stage(sumT, 0.05, 0.4);
    const grow = stage(sumT, 0.5, 0.85);
    const labelIn = stage(sumT, 0.8, 0.95);
    const origin = toCanvas(0, 0);
    const tail = toCanvas(v1.coords[0] * slide, v1.coords[1] * slide);
    const head = toCanvas(v1.coords[0] * slide + v2.coords[0], v1.coords[1] * slide + v2.coords[1]);
    const sumTip = toCanvas(sumVec.coords[0] * grow, sumVec.coords[1] * grow);
    const fullSum = toCanvas(sumVec.coords[0], sumVec.coords[1]);
    const labelPos = { x: (origin.x + fullSum.x) / 2, y: (origin.y + fullSum.y) / 2 - 18 };
    return (
      <g>
        <Arrow from={tail} to={head} color={v2.color} width={3} dashed />
        <text x={(tail.x + head.x) / 2 + 10} y={(tail.y + head.y) / 2 - 10}
          fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={v2.color}>{v2.name}</text>
        {grow > 0 && <Arrow from={origin} to={sumTip} color="var(--color-sum)" width={5} />}
        {labelIn > 0 && (
          <g opacity={labelIn}>
            <rect x={labelPos.x - 38} y={labelPos.y - 16} width="76" height="26" rx="6"
              fill="var(--color-paper)" stroke="var(--color-sum)" strokeWidth="1.5" />
            <text x={labelPos.x} y={labelPos.y + 2} fontSize="11" fontWeight="700" fontFamily="var(--font-mono)"
              textAnchor="middle" fill="var(--color-sum)">{v1.name} + {v2.name}</text>
          </g>
        )}
      </g>
    );
  };

  // Dashed x and y parts of the first vector, as a right triangle.
  // mode 'components' labels the parts; 'magnitude' adds the length.
  const renderParts = (mode) => {
    const [x, y] = vecA.coords;
    if (x === 0 && y === 0) return null;
    const o = toCanvas(0, 0);
    const corner = toCanvas(x, 0);
    const tip = toCanvas(x, y);
    const sq = 10;
    const sx = x >= 0 ? -1 : 1;
    const sy = y >= 0 ? -1 : 1;
    const partColor = 'var(--color-neutral)';
    const xLabel = mode === 'magnitude' ? fmt(Math.abs(x)) : `x = ${fmt(x)} (${x >= 0 ? 'right' : 'left'})`;
    const yLabel = mode === 'magnitude' ? fmt(Math.abs(y)) : `y = ${fmt(y)} (${y >= 0 ? 'up' : 'down'})`;
    return (
      <g>
        {x !== 0 && <line x1={o.x} y1={o.y} x2={corner.x} y2={corner.y} stroke={partColor} strokeWidth="2.5" strokeDasharray="6 4" />}
        {y !== 0 && <line x1={corner.x} y1={corner.y} x2={tip.x} y2={tip.y} stroke={partColor} strokeWidth="2.5" strokeDasharray="6 4" />}
        {x !== 0 && y !== 0 && (
          <path d={`M ${corner.x + sx * sq} ${corner.y} L ${corner.x + sx * sq} ${corner.y + sy * sq} L ${corner.x} ${corner.y + sy * sq}`}
            fill="none" stroke={partColor} strokeWidth="1.5" />
        )}
        {x !== 0 && (
          <text x={(o.x + corner.x) / 2} y={corner.y + (y >= 0 ? 18 : -10)} textAnchor="middle"
            fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={partColor}>{xLabel}</text>
        )}
        {y !== 0 && (
          <text x={corner.x + (x >= 0 ? 10 : -10)} y={(corner.y + tip.y) / 2} textAnchor={x >= 0 ? 'start' : 'end'}
            dominantBaseline="middle" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={partColor}>{yLabel}</text>
        )}
      </g>
    );
  };

  // Length label for the magnitude step, placed beside the arrow on the side away from the triangle.
  const renderLengthLabel = () => {
    const [x, y] = vecA.coords;
    if (x === 0 && y === 0) return null;
    const o = toCanvas(0, 0);
    const tip = toCanvas(x, y);
    const corner = toCanvas(x, 0);
    const mx = (o.x + tip.x) / 2;
    const my = (o.y + tip.y) / 2;
    const len = Math.hypot(tip.x - o.x, tip.y - o.y) || 1;
    let nx = -(tip.y - o.y) / len;
    let ny = (tip.x - o.x) / len;
    if (nx * (corner.x - mx) + ny * (corner.y - my) > 0) { nx = -nx; ny = -ny; }
    const off = 18 + 54 * Math.abs(nx) + 12 * Math.abs(ny);
    const cx = mx + nx * off;
    const cy = my + ny * off;
    return (
      <g>
        <rect x={cx - 54} y={cy - 12} width="108" height="24" rx="6"
          fill="var(--color-paper)" stroke={vecA.color} strokeWidth="1.5" />
        <text x={cx} y={cy + 4} textAnchor="middle"
          fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={vecA.color}>‖{an}‖ ≈ {magA.toFixed(2)}</text>
      </g>
    );
  };

  // The scaled copy c·a, drawn as a dashed amber arrow.
  const renderScaled = () => {
    const tip = toCanvas(scalarC * vecA.coords[0], scalarC * vecA.coords[1]);
    return (
      <g>
        <Arrow from={toCanvas(0, 0)} to={tip} color={AMBER} width={4} dashed />
        <text x={tip.x + 14} y={tip.y + 18} fontSize="13" fontWeight="700" fontFamily="var(--font-mono)" fill={AMBER}>
          {fmt(scalarC)}·{an}
        </text>
      </g>
    );
  };

  // The shadow of a on the line through b, with the perpendicular drop.
  const renderShadow = () => {
    const bb = bx * bx + by * by;
    if (bb === 0) return null;
    const k = dotAB / bb;
    const px = k * bx;
    const py = k * by;
    const far = 40;
    const lineA = toCanvas(-bx * far, -by * far);
    const lineB = toCanvas(bx * far, by * far);
    const o = toCanvas(0, 0);
    const foot = toCanvas(px, py);
    const tip = toCanvas(ax, ay);
    const bl = Math.sqrt(bb);
    const ux = bx / bl, uy = by / bl;
    const toward = Math.hypot(ax - px, ay - py) > 1e-9 ? [(ax - px) / Math.hypot(ax - px, ay - py), (ay - py) / Math.hypot(ax - px, ay - py)] : [-uy, ux];
    const sq = 0.25;
    const back = k >= 0 ? -1 : 1;
    const c1 = toCanvas(px + back * ux * sq, py + back * uy * sq);
    const c2 = toCanvas(px + back * ux * sq + toward[0] * sq, py + back * uy * sq + toward[1] * sq);
    const c3 = toCanvas(px + toward[0] * sq, py + toward[1] * sq);
    return (
      <g>
        <line x1={lineA.x} y1={lineA.y} x2={lineB.x} y2={lineB.y} stroke={vecB.color} strokeWidth="1" strokeOpacity="0.45" strokeDasharray="4 4" />
        <line x1={tip.x} y1={tip.y} x2={foot.x} y2={foot.y} stroke="var(--color-neutral)" strokeWidth="1.5" strokeDasharray="5 4" />
        {Math.hypot(ax - px, ay - py) > 0.2 && Math.abs(k) * bl > 0.2 && (
          <path d={`M ${c1.x} ${c1.y} L ${c2.x} ${c2.y} L ${c3.x} ${c3.y}`} fill="none" stroke="var(--color-neutral)" strokeWidth="1.2" />
        )}
        <line x1={o.x} y1={o.y} x2={foot.x} y2={foot.y} stroke={AMBER} strokeWidth="7" strokeLinecap="round" strokeOpacity="0.85" />
        <text x={foot.x + 12} y={foot.y + (Math.abs(k) * bl < 0.8 ? -18 : 20)} fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill={AMBER}>
          shadow {k >= 0 ? (dotAB === 0 ? '= 0' : 'along ' + bn) : 'backwards'}
        </text>
      </g>
    );
  };

  const renderAngleArc = () => {
    if (!v1 || !v2 || !showAngleEff || v1.id === v2.id) return null;
    const a1 = Math.atan2(v1.coords[1], v1.coords[0]);
    const a2 = Math.atan2(v2.coords[1], v2.coords[0]);
    let diff = a2 - a1;
    if (diff > Math.PI) diff -= 2 * Math.PI;
    if (diff < -Math.PI) diff += 2 * Math.PI;
    const displayAngle = Math.abs((diff * 180) / Math.PI);
    if (displayAngle < 2) return null;
    const cross = v1.coords[0] * v2.coords[1] - v1.coords[1] * v2.coords[0];
    const largeArc = displayAngle > 180 ? 1 : 0;
    const sweep = cross > 0 ? 0 : 1;
    const midAngle = a1 + diff / 2;
    const origin = toCanvas(0, 0);
    const arcR = pixelsPerUnit * 0.8;
    const labelR = arcR + 20;
    const x1 = origin.x + arcR * Math.cos(a1);
    const y1 = origin.y - arcR * Math.sin(a1);
    const x2 = origin.x + arcR * Math.cos(a2);
    const y2 = origin.y - arcR * Math.sin(a2);
    return (
      <g>
        <path
          d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${arcR.toFixed(1)} ${arcR.toFixed(1)} 0 ${largeArc} ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`}
          fill="none"
          stroke="oklch(65% 0.100 70)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x={origin.x + labelR * Math.cos(midAngle)}
          y={origin.y - labelR * Math.sin(midAngle)}
          fill="oklch(65% 0.100 70)"
          fontSize="12"
          fontWeight="700"
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily="var(--font-mono)"
        >
          {displayAngle.toFixed(0)}°
        </text>
      </g>
    );
  };

  const renderParallelogram = () => {
    const active = vectors.filter(v => sumIds.includes(v.id));
    if (!showSumEff || active.length !== 2 || !sumVec) return null;
    const v1 = active[0], v2 = active[1];
    if (v1.id === v2.id) return null;

    const o = toCanvas(0, 0);
    const a = toCanvas(v1.coords[0], v1.coords[1]);
    const b = toCanvas(v2.coords[0], v2.coords[1]);
    const s = toCanvas(sumVec.coords[0], sumVec.coords[1]);
    const cx = (o.x + a.x + s.x + b.x) / 4;
    const cy = (o.y + a.y + s.y + b.y) / 4;
    return (
      <g>
        <polygon points={`${o.x},${o.y} ${a.x},${a.y} ${s.x},${s.y} ${b.x},${b.y}`}
          fill="var(--color-sum)" fillOpacity="0.08"
          stroke="var(--color-sum)" strokeWidth="1.5" strokeDasharray="6 3" strokeOpacity="0.4" />
        <text x={cx} y={cy} fill="oklch(65% 0.100 70)" fontSize="10" fontWeight="700"
          fontFamily="var(--font-mono)" textAnchor="middle" dominantBaseline="middle"
          opacity="0.7">
          {v1.name} + {v2.name}
        </text>
      </g>
    );
  };

  const renderTipToTailChain = () => {
    if (!showSumEff) return null;
    const active = vectors.filter(v => sumIds.includes(v.id));
    if (active.length < 3) return null;

    const segments = [];
    let currentPos = [0, 0];
    const startVec = active[0];
    currentPos = [...startVec.coords];
    
    for (let i = 1; i < active.length; i++) {
      const v = active[i];
      const nextPos = [currentPos[0] + v.coords[0], currentPos[1] + v.coords[1]];
      const fromCanvasPos = toCanvas(currentPos[0], currentPos[1]);
      const toCanvasPos = toCanvas(nextPos[0], nextPos[1]);
      
      segments.push(
        <g key={`chain-${v.id}-${i}`}>
          {renderArrow(fromCanvasPos, toCanvasPos, v.color, 2, true)}
          <text
            x={(fromCanvasPos.x + toCanvasPos.x) / 2}
            y={(fromCanvasPos.y + toCanvasPos.y) / 2 - 8}
            fill={v.color}
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            textAnchor="middle"
            opacity="0.8"
          >
            {v.name}
          </text>
        </g>
      );
      currentPos = nextPos;
    }
    return segments;
  };

  const renderVector = (vec) => {
    const origin = toCanvas(0, 0);
    const tip = toCanvas(vec.coords[0], vec.coords[1]);
    const isSelected = selectedId === vec.id;
    const dx = tip.x - origin.x;
    const dy = tip.y - origin.y;
    const a = Math.atan2(dy, dx);
    const tx = tip.x + 16;
    const ty = tip.y;
    // Hit area radius in pixels
    const hitR = 18;
    return (
      <g key={vec.id}>
        {renderArrow(origin, tip, vec.color, isSelected ? 4 : 3)}
        {/* Large invisible hit area for dragging */}
        <circle
          cx={tip.x}
          cy={tip.y}
          r={hitR}
          fill="transparent"
          stroke="transparent"
          style={{ cursor: 'move', pointerEvents: 'all' }}
        />
        {/* Label */}
        <text x={tx} y={ty} fill={vec.color} fontSize="13" fontWeight="700"
          fontFamily="var(--font-mono)" dominantBaseline="middle">
          {vec.name}
        </text>
        <text x={tx} y={ty + 15}
          fill="var(--color-muted)" fontSize="9" fontFamily="var(--font-mono)" dominantBaseline="middle">
          [{vec.coords[0].toFixed(1)}, {vec.coords[1].toFixed(1)}]
        </text>
      </g>
    );
  };

  return (
    <div className="h-full flex flex-col overflow-hidden relative">
      {/* Top Control Bar */}
      <LessonToolbar>
        <div className="flex items-center gap-1">
          <IconButton onClick={zoomOut} title="Zoom Out" icon={ZoomOut} />
          <ToolbarReadout>{Math.round(zoom * 100)}%</ToolbarReadout>
          <IconButton onClick={zoomIn} title="Zoom In" icon={ZoomIn} />
          <IconButton onClick={() => setPan({ x: 0, y: 0 })} title="Reset Position" icon={Move} />
        </div>

        <ToolbarSpacer />

        {/* Quick math display */}
        {has('sum') && activeSumVectors.length > 0 && (
          <div className="hidden lg:flex items-center gap-1.5 text-xs font-mono flex-wrap">
            {activeSumVectors.map((v, idx) => (
              <span key={v.id} className="flex items-center gap-1">
                {idx > 0 && <span className="text-sm font-light mr-1" style={{ color: 'var(--color-muted)' }}>+</span>}
                <span className="font-bold mr-0.5" style={{ color: v.color }}>{v.name}</span>
                <div
                  className="px-2 py-0.5 rounded-lg font-semibold"
                  style={{
                    backgroundColor: 'var(--color-paper-2)',
                    color: v.color,
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  [{v.coords[0].toFixed(1)}, {v.coords[1].toFixed(1)}]
                </div>
              </span>
            ))}
            
            {activeSumVectors.length >= 2 && sumVec && (
              <>
                <span className="text-sm font-light" style={{ color: 'var(--color-muted)' }}>=</span>
                <span className="font-bold text-accent">Σ</span>
                <div
                  className="px-2 py-0.5 rounded-lg font-semibold"
                  style={{
                    backgroundColor: 'var(--color-accent)',
                    color: 'var(--color-paper)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  [{sumVec.coords[0].toFixed(1)}, {sumVec.coords[1].toFixed(1)}]
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <ToggleChip active={learnMode} onClick={() => setLearnMode(!learnMode)}>Learn</ToggleChip>
          {has('sum') && <ToggleChip active={showSum} onClick={() => setShowSum(!showSum)}>Sum</ToggleChip>}
          {has('angle') && <ToggleChip active={showAngle} onClick={() => setShowAngle(!showAngle)}>Angle</ToggleChip>}
          {has('sum') && <ToggleChip
            active={showSumAnimation}
            activeColor="var(--color-sum)"
            title="Play the tip-to-tail animation"
            onClick={() => {
              if (showSumAnimation) {
                setShowSumAnimation(false);
                setShowSum(true);
                setShowAngle(true);
              } else {
                playSumAnimation();
              }
            }}
          >
            Sum Anim
          </ToggleChip>}
        </div>

        <IconButton onClick={resetAll} title="Reset All" icon={RotateCcw} />
      </LessonToolbar>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Guided Learning Card */}
        {learnMode && <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} onFinish={() => setQuizOpen(true)} />}

        {/* Canvas + Right Panel */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Main Canvas area */}
          <div className="flex-1 min-h-0 min-w-0 relative">
            <svg
              ref={canvasRef}
              className="w-full h-full cursor-grab active:cursor-grabbing select-none"
              style={{
                backgroundColor: 'var(--color-paper)',
                display: 'block',
                touchAction: 'none',
              }}
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={(e) => {
                const touch = e.touches[0];
                handleMouseDown({ button: 0, clientX: touch.clientX, clientY: touch.clientY, altKey: false });
              }}
              onTouchMove={(e) => {
                const touch = e.touches[0];
                handleMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
              }}
              onTouchEnd={handleMouseUp}
            >
              <PlaneGrid plane={plane} />
              <PlaneAxes plane={plane} />
              {renderParallelogram()}
              {renderTipToTailChain()}
              {only('shadow') && renderShadow()}
              {(only('components') || only('magnitude')) && renderParts(only('magnitude') ? 'magnitude' : 'components')}
              {visibleVectors.map(renderVector)}
              {only('scalar') && renderScaled()}
              {only('magnitude') && renderLengthLabel()}
              {showSumEff && sumVec && (() => {
                const sumTip = toCanvas(sumVec.coords[0], sumVec.coords[1]);
                const origin = toCanvas(0, 0);
                return (
                  <g>
                    {renderArrow(origin, sumTip, sumVec.color, 4)}
                    <text
                      x={sumTip.x + 18}
                      y={sumTip.y - 10}
                      fill={sumVec.color} fontSize="14" fontWeight="700" fontFamily="var(--font-mono)"
                    >
                      Σ
                    </text>
                  </g>
                );
              })()}
              {renderAngleArc()}

              {renderSumAnimation()}
            </svg>

            {/* ── Vector Legend Overlay ── */}
            <div
              className="absolute top-3 left-3 rounded-xl overflow-hidden"
              style={{
                backgroundColor: 'color-mix(in oklch, var(--color-paper) 88%, transparent)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid var(--color-rule)',
                boxShadow: 'var(--shadow-md)',
                maxWidth: '220px',
                minWidth: '160px',
              }}
            >
              <div className="px-3 py-2 flex items-center justify-between"
                style={{ borderBottom: '1px solid var(--color-rule)' }}>
                <span className="text-xs font-semibold" style={{
                  color: 'var(--color-neutral)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  fontFamily: 'var(--font-body)',
                }}>
                  Vectors ({visibleVectors.length})
                </span>
                {has('add') && (
                <button onClick={addVector}
                  className="p-1 rounded-md transition-all duration-150 flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--color-accent)',
                    color: 'var(--color-paper)',
                  }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
                  onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                  title="Add Vector">
                  <Plus className="w-3.5 h-3.5" />
                </button>
                )}
              </div>
              <div className="px-2 py-1.5 space-y-0.5" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                {visibleVectors.map(vec => {
                  const isSelected = selectedId === vec.id;
                  const isInSum = sumIds.includes(vec.id);
                  return (
                    <div
                      key={vec.id}
                      onClick={() => setSelectedId(vec.id)}
                      className="group flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-all duration-100"
                      style={{
                        backgroundColor: isSelected ? 'rgba(75,160,195,0.15)' : isInSum ? 'rgba(88,0,150,0.08)' : 'transparent',
                        borderWidth: isInSum ? '1.5px' : '0',
                        borderStyle: 'solid',
                        borderColor: isInSum ? 'var(--color-sum)' : 'transparent',
                      }}
                      onMouseEnter={e => {
                        if (!isSelected && !isInSum) e.currentTarget.style.backgroundColor = 'var(--color-paper-2)';
                      }}
                      onMouseLeave={e => {
                        if (!isSelected && !isInSum) e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      {/* Checkbox for sum inclusion */}
                      {has('sum') && (
                      <input
                        type="checkbox"
                        checked={sumIds.includes(vec.id)}
                        onChange={(e) => {
                          e.stopPropagation();
                          if (sumIds.includes(vec.id)) {
                            if (sumIds.length > 1) {
                              setSumIds(prev => prev.filter(id => id !== vec.id));
                            }
                          } else {
                            setSumIds(prev => [...prev, vec.id]);
                          }
                        }}
                        className="w-3.5 h-3.5 rounded border-gray-300 cursor-pointer flex-shrink-0"
                        style={{ accentColor: 'var(--color-accent)' }}
                        title="Include in Sum Addition"
                      />
                      )}
                      {/* Color dot */}
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: vec.color }} />
                      {/* Name */}
                      <span className="text-xs font-bold flex-shrink-0" style={{ color: vec.color, fontFamily: 'var(--font-mono)' }}>
                        {vec.name}
                      </span>
                      {/* Coords */}
                      <span className="text-xs flex-1" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
                        [{vec.coords[0].toFixed(1)}, {vec.coords[1].toFixed(1)}]
                      </span>
                      {/* Delete button */}
                      {vectors.length > 1 && (
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteVector(vec.id); }}
                          className="p-0.5 rounded transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100"
                          style={{ color: 'oklch(52% 0.140 25)' }}
                          onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.backgroundColor = 'rgba(175,90,65,0.08)'; }}
                          onMouseLeave={e => { e.currentTarget.style.opacity = ''; e.currentTarget.style.backgroundColor = 'transparent'; }}
                          title="Delete"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {/* Sum entry */}
                {showSumEff && sumVec && vectors.length >= 2 && (
                  <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg border-t mt-1 pt-1.5"
                    style={{ borderColor: 'var(--color-sum)' }}>
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: 'var(--color-sum)' }} />
                    <span className="text-xs font-bold flex-shrink-0" style={{ color: 'var(--color-sum)', fontFamily: 'var(--font-mono)' }}>
                      Σ
                    </span>
                    <span className="text-xs flex-1" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
                      [{sumVec.coords[0].toFixed(1)}, {sumVec.coords[1].toFixed(1)}]
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel */}
          <div className="relative flex-shrink-0 border-l" style={{ borderColor: 'var(--color-rule)', backgroundColor: 'var(--color-paper)' }}>
            <div
              className="w-72 lg:w-80 xl:w-96 min-h-0 overflow-y-auto overflow-x-hidden p-3 space-y-3"
              style={{ maxHeight: 'calc(100vh - 100px)' }}
            >

              {/* Scaling slider (scaling step only) */}
              {only('scalar') && (
                <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)', border: `1.5px solid ${AMBER}` }}>
                  <PanelTitle className="mb-2">Scale by c</PanelTitle>
                  <input
                    type="range" min={-2} max={3} step={0.5} value={scalarC}
                    onChange={e => setScalarC(parseFloat(e.target.value))}
                    className="w-full" style={{ accentColor: AMBER }}
                    aria-label="Scale factor c"
                  />
                  <div className="flex justify-between text-xs font-mono mt-0.5" style={{ color: 'var(--color-muted)' }}>
                    <span>−2</span><span>0</span><span>3</span>
                  </div>
                  <div className="text-center text-sm font-mono font-semibold mt-2" style={{ color: AMBER }}>c = {fmt(scalarC)}</div>
                  <div className="text-xs text-center mt-1 font-mono" style={{ color: 'var(--color-ink)' }}>
                    {fmt(scalarC)}·{an} = ({fmt(scalarC)} × {fmt(ax)}, {fmt(scalarC)} × {fmt(ay)}) = ({fmt(scalarC * ax)}, {fmt(scalarC * ay)})
                  </div>
                </div>
              )}
              {/* Selected Vector Details */}
              {selectedVec && (
                <div
                  className="p-3 rounded-xl"
                  style={{ backgroundColor: 'var(--color-paper-2)' }}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 rounded-full flex-shrink-0" style={{ backgroundColor: selectedVec.color }} />
                      {editingId === selectedVec.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                            className="w-10 px-1.5 py-0.5 text-sm font-bold text-center rounded outline-none"
                            style={{
                              backgroundColor: 'var(--color-paper)',
                              border: '2px solid var(--color-accent)',
                              color: 'var(--color-ink)',
                              fontFamily: 'var(--font-mono)',
                            }}
                            maxLength={2}
                            autoFocus
                          />
                          <button onClick={saveEdit}
                            className="p-1 rounded-lg transition-colors"
                            style={{ backgroundColor: 'oklch(52% 0.120 155)', color: 'var(--color-paper)' }}>
                            <Check className="w-3 h-3" />
                          </button>
                          <button onClick={() => setEditingId(null)}
                            className="p-1 rounded-lg transition-colors"
                            style={{ backgroundColor: 'var(--color-rule)', color: 'var(--color-ink-2)' }}>
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-bold text-sm" style={{ color: selectedVec.color, fontFamily: 'var(--font-mono)' }}>
                            {selectedVec.name}
                          </span>
                          <button onClick={() => startEditing(selectedVec)}
                            className="p-1 rounded-lg transition-colors"
                            style={{ color: 'var(--color-muted)' }}
                            onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--color-paper-3)'}
                            onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                            title="Rename">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                    {vectors.length > 1 && (
                      <button onClick={() => deleteVector(selectedVec.id)}
                        className="p-1 rounded-lg transition-colors"
                        style={{ color: 'oklch(52% 0.140 25)' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(175,90,65,0.08)'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                        title="Delete Vector">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div
                    className="text-sm font-mono font-bold text-center py-2 rounded-xl mb-2"
                    style={{
                      backgroundColor: 'var(--color-paper)',
                      color: 'var(--color-ink)',
                      fontFamily: 'var(--font-mono)',
                      border: '1px solid var(--color-rule)',
                    }}
                  >
                    [{selectedVec.coords[0].toFixed(2)}, {selectedVec.coords[1].toFixed(2)}]
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded-xl text-center" style={{ backgroundColor: 'var(--color-paper)' }}>
                      <div className="text-xs mb-0.5" style={{ color: 'var(--color-muted)' }}>|{selectedVec.name}|</div>
                      <div className="font-mono font-semibold text-sm" style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-mono)' }}>
                        {magnitude(selectedVec.coords).toFixed(2)}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--color-muted)', fontSize: '0.65rem' }}>magnitude</div>
                    </div>
                    <div className="p-2 rounded-xl text-center" style={{ backgroundColor: 'var(--color-paper)' }}>
                      <div className="text-xs mb-0.5" style={{ color: 'var(--color-muted)' }}>θ</div>
                      <div className="font-mono font-semibold text-sm" style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-mono)' }}>
                        {(Math.atan2(selectedVec.coords[1], selectedVec.coords[0]) * 180 / Math.PI).toFixed(0)}°
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--color-muted)', fontSize: '0.65rem' }}>direction</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Vector Addition */}
              {has('panel-add') && activeSumVectors.length >= 1 && (
                <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                  <PanelTitle className="mb-3">Vector Addition</PanelTitle>

                  {/* Vectors displayed side by side with operators */}
                  <div className="flex items-center justify-center gap-2 mb-3">
                    {activeSumVectors.map((v, i) => (
                      <div key={v.id} className="flex items-center gap-2">
                        {i > 0 && (
                          <span className="text-lg font-bold" style={{ color: 'var(--color-accent)' }}>+</span>
                        )}
                        <div className="px-2 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--color-paper)' }}>
                          <VectorDisplay coords={v.coords} name={v.name} color={v.color} />
                        </div>
                      </div>
                    ))}
                    {activeSumVectors.length >= 1 && sumVec && (
                      <>
                        <span className="text-lg font-bold" style={{ color: 'var(--color-accent)' }}>=</span>
                        <div className="px-2 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}>
                          <VectorDisplay coords={sumVec.coords} name="" />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Step-by-step calculation */}
                  <div className="text-center py-2 px-3 rounded-lg" style={{ backgroundColor: 'var(--color-paper)', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--color-ink)' }}>
                    <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Add coordinates:</div>
                    <div>
                      x: {activeSumVectors.map((v, i) => (
                        <span key={i}>
                          {i > 0 && <span style={{ color: 'var(--color-accent)' }}> + </span>}
                          <span style={{ color: v.color }}>{v.coords[0].toFixed(1)}</span>
                        </span>
                      ))} <span>= </span>
                      <span style={{ fontWeight: 600 }}>{sumVec?.coords[0].toFixed(2)}</span>
                    </div>
                    <div>
                      y: {activeSumVectors.map((v, i) => (
                        <span key={i}>
                          {i > 0 && <span style={{ color: 'var(--color-accent)' }}> + </span>}
                          <span style={{ color: v.color }}>{v.coords[1].toFixed(1)}</span>
                        </span>
                      ))} <span>= </span>
                      <span style={{ fontWeight: 600 }}>{sumVec?.coords[1].toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Magnitude */}
                  {sumVec && (
                    <div className="text-center text-xs pt-2 border-t" style={{ color: 'var(--color-muted)', borderColor: 'var(--color-rule)' }}>
                      <span dangerouslySetInnerHTML={{ __html: katex.renderToString(`||\\vec{a}+\\vec{b}|| = ${magnitude(sumVec.coords).toFixed(3)}`, { displayMode: false, throwOnError: false }) }} />
                    </div>
                  )}
                </div>
              )}

              {/* Dot Product */}
              {has('panel-dot') && vectors.length >= 2 && v1 && v2 && (
                <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                  <PanelTitle className="mb-3">Dot Product</PanelTitle>

                  {/* Vectors displayed side by side with dot product symbol */}
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <div className="px-2 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--color-paper)' }}>
                      <VectorDisplay coords={v1.coords} name={v1.name} color={v1.color} />
                    </div>
                    <span className="text-lg font-bold" style={{ color: 'var(--color-accent)' }}>
                      <span dangerouslySetInnerHTML={{ __html: katex.renderToString('\\cdot', { displayMode: false, throwOnError: false }) }} />
                    </span>
                    <div className="px-2 py-1.5 rounded-lg" style={{ backgroundColor: 'var(--color-paper)' }}>
                      <VectorDisplay coords={v2.coords} name={v2.name} color={v2.color} />
                    </div>
                    <span className="text-lg font-bold" style={{ color: 'var(--color-accent)' }}>=</span>
                    <div className="px-2 py-1.5 rounded-lg font-mono font-bold" style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}>
                      {dotProd.toFixed(3)}
                    </div>
                  </div>

                  {/* Step-by-step calculation */}
                  <div className="text-center py-2 px-3 rounded-lg" style={{ backgroundColor: 'var(--color-paper)', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--color-ink)' }}>
                    <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Multiply matching components:</div>
                    <div className="mb-0.5">
                      <span style={{ color: v1.color }}>{v1.coords[0].toFixed(1)}</span>
                      <span style={{ color: 'var(--color-accent)' }}> × </span>
                      <span style={{ color: v2.color }}>{v2.coords[0].toFixed(1)}</span>
                      <span> + </span>
                      <span style={{ color: v1.color }}>{v1.coords[1].toFixed(1)}</span>
                      <span style={{ color: 'var(--color-accent)' }}> × </span>
                      <span style={{ color: v2.color }}>{v2.coords[1].toFixed(1)}</span>
                    </div>
                    <div style={{ fontWeight: 600 }}>
                      = a · b = {dotProd.toFixed(3)}
                    </div>
                  </div>

                  {/* Angle indicator */}
                  {dotProd < 0 ? (
                    <div className="text-center text-xs p-1.5 rounded-lg mt-2" style={{ backgroundColor: 'rgba(200,155,50,0.15)', color: 'oklch(65% 0.08 70)' }}>
                      ↓ Obtuse angle ({angle.toFixed(0)}°) — opposite direction
                    </div>
                  ) : Math.abs(dotProd) < 0.001 ? (
                    <div className="text-center text-xs p-1.5 rounded-lg mt-2" style={{ backgroundColor: 'rgba(100,170,195,0.12)', color: 'oklch(52% 0.08 195)' }}>
                      ⊥ Perpendicular ({angle.toFixed(0)}°) — no overlap
                    </div>
                  ) : (
                    <div className="text-center text-xs p-1.5 rounded-lg mt-2" style={{ backgroundColor: 'rgba(75,180,140,0.12)', color: 'oklch(52% 0.08 155)' }}>
                      ↑ Acute angle ({angle.toFixed(0)}°) — similar direction
                    </div>
                  )}

                  {/* Magnitudes */}
                  <div className="text-center text-xs pt-2 border-t" style={{ color: 'var(--color-muted)', borderColor: 'var(--color-rule)' }}>
                    <span dangerouslySetInnerHTML={{ __html: katex.renderToString(`||\\vec{a}|| = ${mag1.toFixed(2)}, ||\\vec{b}|| = ${mag2.toFixed(2)}, angle = ${angle.toFixed(0)} deg`, { displayMode: false, throwOnError: false }) }} />
                  </div>
                </div>
              )}

              {/* Add Vector button in sidebar */}
              {has('add') && (
              <button onClick={addVector}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-all duration-150 border"
                style={{
                  backgroundColor: 'var(--color-accent)',
                  color: 'var(--color-paper)',
                  borderColor: 'var(--color-accent)',
                  boxShadow: 'var(--shadow-accent)',
                }}
                onMouseEnter={e => { e.currentTarget.style.opacity = '0.88'; e.currentTarget.style.boxShadow = 'none'; }}
                onMouseLeave={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.boxShadow = 'var(--shadow-accent)'; }}>
                <Plus className="w-3.5 h-3.5" />
                Add Vector
              </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom hint bar */}
      <HintBar hints={['Drag tip to move', 'Scroll to zoom', 'Alt+drag to pan', 'Click ✏ to rename']} />
      {quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
    </div>
  );
}