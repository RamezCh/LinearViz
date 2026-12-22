import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Move } from 'lucide-react';
import TransformGrid from '../../components/Canvas/TransformGrid';
import { Matrix } from '../../components/UI/Math';
import {
  StepCard, QuickTip, IconButton, ToggleChip, PanelTitle, HintBar,
  LessonToolbar, ToolbarSpacer, ToolbarReadout, useGuidedSteps, ModuleQuiz,
} from '../../components/Lesson';
import {
  rotationMatrix, scaleMatrix, shearMatrix, reflectMatrix,
  det2x2, isInvertible, multiply
} from '../../utils/linalg';

const MIN_ZOOM = 30;
const MAX_ZOOM = 150;
const DEFAULT_ZOOM = 100;

const PRESET_LABELS = {
  rotate: 'Rotate', stretch: 'Stretch', shear: 'Shear', identity: 'Identity',
  reflectX: 'Flip ↑↓', reflectY: 'Flip ←→', reflectDiag: 'Flip ↔',
};
const STEP_GRADIENT = 'linear-gradient(to right, rgba(99,102,241,0.06), rgba(139,92,246,0.06))';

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

// True when matrix m matches target t entry by entry (within tol).
const near = (m, t, tol = 0.02) => m.every((row, i) => row.every((v, j) => Math.abs(v - t[i][j]) < tol));
const fmt = (n) => (Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : n.toFixed(2));

export default function TransformationsModule() {
  const [matrix, setMatrix] = useState([[1, 0], [0, 1]]);
  const [matrixB, setMatrixB] = useState([[1, 0], [0, 1]]);
  const [selectedPreset, setSelectedPreset] = useState('identity');
  const [rotationAngle, setRotationAngle] = useState(45);
  const [scaleX, setScaleX] = useState(2);
  const [scaleY, setScaleY] = useState(1);
  const [shearK, setShearK] = useState(0.5);
  const [currentStep, setCurrentStep] = useState(0);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [showBasis, setShowBasis] = useState(true);
  const [showShape, setShowShape] = useState(true);
  const [showCompose, setShowCompose] = useState(false);
  const [composeOrder, setComposeOrder] = useState('AB');
  const [composeAnimStep, setComposeAnimStep] = useState(0);
  const [composeViewMode, setComposeViewMode] = useState('preview');
  const [animationPhase, setAnimationPhase] = useState(0);
  const [animationProgress, setAnimationProgress] = useState(0);
  const [learnMode, setLearnMode] = useState(true);
  const [animProgress, setAnimProgress] = useState(1);

  const [quickTipVisible, setQuickTipVisible] = useState(true);
  const [composePlayed, setComposePlayed] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [activePresetForTip, setActivePresetForTip] = useState(null);

  const canvasRef = useRef(null);
  const isPanning = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  const det = useMemo(() => det2x2(matrix), [matrix]);
  const detB = useMemo(() => det2x2(matrixB), [matrixB]);
  const invertible = useMemo(() => isInvertible(matrix), [matrix]);
  const composedMatrix = useMemo(() => {
    try {
      const result = composeOrder === 'AB' ? multiply(matrix, matrixB) : multiply(matrixB, matrix);
      if (!result || result.length !== 2 || result[0].length !== 2 || result[1].length !== 2) {
        return [[1, 0], [0, 1]];
      }
      const safe = result.map(row => row.map(v => (isFinite(v) ? v : 0)));
      return safe;
    } catch {
      return [[1, 0], [0, 1]];
    }
  }, [matrix, matrixB, composeOrder]);
  const detCompose = useMemo(() => det2x2(composedMatrix), [composedMatrix]);

  const transformType = useMemo(() => {
    const m = matrix;
    const absDet = Math.abs(det2x2(m));
    if (absDet < 1e-10) return 'Singular';
    if (Math.abs(m[0][0] - 1) < 1e-10 && Math.abs(m[1][1] - 1) < 1e-10 && Math.abs(m[0][1]) < 1e-10 && Math.abs(m[1][0]) < 1e-10) return 'Identity (no change)';
    if (Math.abs(m[0][1] + m[1][0]) < 1e-10 && Math.abs(m[0][1] - m[1][0]) < 1e-10 && Math.abs(m[0][0] - m[1][1]) < 1e-10 && Math.abs(Math.abs(m[0][0]) - 1) < 1e-10) return 'Rotation';
    if (Math.abs(m[0][1]) < 1e-10 && Math.abs(m[1][0]) < 1e-10) return 'Stretch';
    if (Math.abs(m[0][0] - 1) < 1e-10 && Math.abs(m[1][1] - 1) < 1e-10 && (Math.abs(m[0][1]) > 1e-10 || Math.abs(m[1][0]) > 1e-10)) return 'Shear';
    return 'General';
  }, [matrix]);

  const [[ma, mb], [mc, md]] = matrix;
  const area = Math.abs(det);

  const stepDefs = [
    {
      title: 'Moving the whole plane',
      concept: 'A transformation moves every point of the plane at once. Grid lines stay straight and evenly spaced, and the origin never moves.',
      action: 'Click any preset and watch the grid move',
      check: (c) => !near(c.matrix, [[1, 0], [0, 1]], 0.05),
      tip: { title: 'Try a preset', tip: 'Each button below moves the plane in a different way. The faint grid shows where things started.', action: 'Watch a grid line: it stays straight the whole time.', presets: ['rotate', 'stretch', 'shear'] },
    },
    {
      title: 'Follow î and ĵ',
      concept: 'Watch the two arrows. The red arrow î starts at $(1, 0)$ and the green arrow ĵ starts at $(0, 1)$. Drag their tips: wherever they land, the whole grid follows.',
      action: 'Drag the tip of î until it points straight up',
      check: (c) => Math.abs(c.matrix[0][0]) < 0.15 && c.matrix[1][0] > 0.5,
    },
    {
      title: 'The matrix records where they land',
      concept: `In $M = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$ the first column $(a, c)$ is where î lands and the second column $(b, d)$ is where ĵ lands. Right now î lands at $(${fmt(ma)}, ${fmt(mc)})$ and ĵ at $(${fmt(mb)}, ${fmt(md)})$.`,
      action: 'In the panel, type a matrix that sends î to (2, 0) and keeps ĵ at (0, 1)',
      check: (c) => near(c.matrix, [[2, 0], [0, 1]]),
      tip: { title: 'Where to type', tip: 'Matrix M in the right panel: a and c are î (red), b and d are ĵ (green).', action: 'Set a = 2, c = 0, b = 0, d = 1.', presets: ['identity'] },
    },
    {
      title: 'Spinning without stretching',
      concept: 'A rotation turns î and ĵ by the same angle. The square spins but keeps its size: area stays 1.',
      action: 'Rotate by 90°, so î points straight up',
      check: (c) => near(c.matrix, [[0, -1], [1, 0]]),
      tip: { title: 'Rotation', tip: 'Pick Rotate, then use the angle slider on the canvas.', action: 'At 90°, î points up and ĵ points left.', presets: ['rotate'] },
    },
    {
      title: 'Stretching and flipping',
      concept: 'A stretch scales the x direction by $s_x$ and the y direction by $s_y$. A negative number flips that direction.',
      action: 'Set sx = 2 and sy = −1',
      check: (c) => near(c.matrix, [[2, 0], [0, -1]]),
      tip: { title: 'Stretch', tip: 'Pick Stretch, then use the two sliders on the canvas.', action: 'The square becomes 2 wide and is flipped upside down.', presets: ['stretch'] },
    },
    {
      title: 'Slanting without squashing',
      concept: 'A shear slides the top of the square sideways. It becomes a slanted parallelogram, but its area stays exactly 1.',
      action: 'Make a shear with k = 1',
      check: (c) => near(c.matrix, [[1, 1], [0, 1]]),
      tip: { title: 'Shear', tip: 'Pick Shear, then use the k slider. ĵ moves sideways while î stays put.', action: 'At k = 1, ĵ lands at (1, 1).', presets: ['shear'] },
    },
    {
      title: 'Mirror flips',
      concept: 'A reflection flips the plane like a mirror. Look at the order of the arrows: turning from î to ĵ is now clockwise instead of counter-clockwise.',
      action: 'Flip the plane left ↔ right, so î points left',
      check: (c) => near(c.matrix, [[-1, 0], [0, 1]]),
      tip: { title: 'Reflections', tip: 'Three flips: top ↔ bottom, left ↔ right, and across the diagonal line y = x.', action: 'Try all three, then finish on left ↔ right.', presets: ['reflectY', 'reflectX', 'reflectDiag'] },
    },
    {
      title: 'How much area changes',
      concept: `The shaded square started with area 1. Now its area is ${fmt(area)}, and every shape in the plane grows or shrinks by that same factor. Module 4 names this number the determinant.`,
      action: 'Drag î and ĵ onto the same line so the area becomes 0',
      check: (c) => Math.abs(c.det) < 0.02,
      tip: { title: 'Squash it flat', tip: 'When î and ĵ point along one line, the square has no area left: the whole plane collapses onto that line.', action: 'Drag ĵ onto the line through î.', presets: [] },
    },
    {
      title: 'Two steps in one',
      concept: 'Turn on Compose to add a second matrix B. In $A \\times B$, B acts first and then A. Press Animate to watch the two stages.',
      action: 'Turn on Compose and press Animate',
      check: (c) => c.composePlayed,
      compose: true,
      tip: { title: 'Pick a B', tip: 'Use the B presets in the Compose panel, e.g. Rotate 45°.', action: 'Watch the highlights: B first, then A.', presets: [] },
    },
    {
      title: 'Order matters',
      concept: 'Doing B and then A usually ends somewhere different from doing A and then B. Switch the order and compare.',
      action: 'Switch to B × A',
      check: (c) => c.composeOrder === 'BA',
      compose: true,
      tip: { title: 'A clear example', tip: 'Set A to Stretch and B to Rotate 45°, then flip between A × B and B × A.', action: 'The final shapes are different: AB ≠ BA.', presets: ['stretch'] },
    },
    {
      title: 'Your turn: experiment',
      concept: 'You have full control. Drag î and ĵ, type numbers, or combine presets. Try to predict the result before you look.',
      compose: true,
      tip: { title: 'Ideas', tip: 'Rotate then stretch, shear then flip, or squash everything onto a line.', action: 'Before each change, guess where î and ĵ will land.', presets: ['rotate', 'stretch', 'shear', 'identity'] },
    },
  ];

  const steps = useGuidedSteps(stepDefs, currentStep, { matrix, det, composePlayed, composeOrder });
  const stepDef = stepDefs[currentStep];
  const quickTip = learnMode ? stepDef.tip : null;
  const composeAllowed = !learnMode || stepDef.compose;

  useEffect(() => {
    setQuickTipVisible(true);
    setActivePresetForTip(null);
    if (learnMode && !stepDefs[currentStep].compose) setShowCompose(false);
    // A flattened A (left over from the area step) makes Compose useless: start from a stretch.
    if (learnMode && stepDefs[currentStep].compose && Math.abs(det) < 0.05) {
      setScaleX(2);
      setScaleY(1);
      applyPreset('stretch', { sx: 2, sy: 1 });
    }
    // Only when the step changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, learnMode]);

  useEffect(() => {
    setAnimationPhase(0);
    if (!showCompose) {
      setComposeAnimStep(0);
      return;
    }
    setComposeAnimStep(1);
    const timer2 = setTimeout(() => setComposeAnimStep(2), 600);
    return () => {
      clearTimeout(timer2);
    };
  }, [showCompose, matrix, matrixB, composeOrder]);

  const playAnimation = useCallback(() => {
    setComposePlayed(true);
    setAnimationPhase(1);
    setAnimationProgress(0);
    
    // Two stages: identity -> first-applied matrix -> product.
    // In A x B, B acts on the vector first, so B is the first stage.
    const startTime = performance.now();
    const duration = 2400;
    
    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      setAnimationProgress(progress);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setAnimationPhase(2);
        setTimeout(() => {
          setAnimationPhase(0);
          setAnimationProgress(0);
        }, 500);
      }
    };
    
    requestAnimationFrame(animate);
  }, []);

  // Bumped on every change so an older preset animation stops when a newer one starts.
  const presetAnimRef = useRef(0);

  // opts: { angle, sx, sy, k } override the slider values (sliders pass the new value,
  // since state has not updated yet); { instant: true } skips the animation.
  const applyPreset = useCallback((preset, opts = {}) => {
    setSelectedPreset(preset);
    setActivePresetForTip(preset);
    const startMatrix = matrix.map(row => [...row]);
    let targetMatrix;

    switch (preset) {
      case 'identity': targetMatrix = [[1, 0], [0, 1]]; break;
      case 'rotate': targetMatrix = rotationMatrix(opts.angle ?? rotationAngle); break;
      case 'stretch': targetMatrix = scaleMatrix(opts.sx ?? scaleX, opts.sy ?? scaleY); break;
      case 'shear': targetMatrix = shearMatrix(opts.k ?? shearK); break;
      case 'reflectX': targetMatrix = reflectMatrix('x'); break;
      case 'reflectY': targetMatrix = reflectMatrix('y'); break;
      case 'reflectDiag': targetMatrix = reflectMatrix('y=x'); break;
      default: targetMatrix = [[1, 0], [0, 1]];
    }

    const token = ++presetAnimRef.current;
    if (opts.instant) {
      setMatrix(targetMatrix);
      setAnimProgress(1);
      return;
    }

    setAnimProgress(0);
    const startTime = performance.now();
    const duration = 400;
    const easeInOut = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    const animate = (now) => {
      if (token !== presetAnimRef.current) return;
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeInOut(progress);

      const interpolated = [
        [startMatrix[0][0] + (targetMatrix[0][0] - startMatrix[0][0]) * eased, startMatrix[0][1] + (targetMatrix[0][1] - startMatrix[0][1]) * eased],
        [startMatrix[1][0] + (targetMatrix[1][0] - startMatrix[1][0]) * eased, startMatrix[1][1] + (targetMatrix[1][1] - startMatrix[1][1]) * eased],
      ];

      setMatrix(interpolated);
      setAnimProgress(eased);

      if (progress < 1) requestAnimationFrame(animate);
      else setAnimProgress(1);
    };

    requestAnimationFrame(animate);
  }, [matrix, rotationAngle, scaleX, scaleY, shearK]);

  const handleZoomChange = useCallback((deltaOrValue) => {
    if (typeof deltaOrValue === 'number' && deltaOrValue > 0.5 && deltaOrValue < 3) {
      setZoom(z => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z * deltaOrValue))));
    } else {
      setZoom(z => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z + (deltaOrValue > 0 ? 10 : -10))));
    }
  }, []);

  const handleMatrixEntryChange = useCallback((row, col, value) => {
    presetAnimRef.current += 1;
    setMatrix(prev => {
      const newMatrix = prev.map(r => [...r]);
      newMatrix[row][col] = Math.max(-3, Math.min(3, value));
      return newMatrix;
    });
    setSelectedPreset('custom');
  }, []);

  const handleMatrixBEntryChange = useCallback((row, col, value) => {
    setMatrixB(prev => {
      const newMatrix = prev.map(r => [...r]);
      newMatrix[row][col] = Math.max(-3, Math.min(3, value));
      return newMatrix;
    });
  }, []);

  // Dragging the tip of î (col 0) or ĵ (col 1) on the grid sets that column.
  const handleBasisDrag = useCallback((col, x, y) => {
    presetAnimRef.current += 1;
    const clamp = (v) => Math.max(-3, Math.min(3, v));
    setMatrix(prev => {
      const next = prev.map(r => [...r]);
      next[0][col] = clamp(x);
      next[1][col] = clamp(y);
      return next;
    });
    setSelectedPreset('custom');
  }, []);

  const isDraggingEntry = useRef(false);
  const dragEntryRef = useRef({ row: 0, col: 0, startY: 0, startValue: 0, isMatrixB: false });

  const handleDragEntry = useCallback((row, col, value, clientY, isMatrixB = false) => {
    isDraggingEntry.current = true;
    dragEntryRef.current = { row, col, startY: clientY, startValue: value, isMatrixB };
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'ns-resize';
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (isPanning.current) {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      setPan(p => ({ x: p.x + dx, y: p.y + dy }));
      lastPos.current = { x: e.clientX, y: e.clientY };
    }
    if (isDraggingEntry.current) {
      e.preventDefault();
      const { row, col, startY, startValue, isMatrixB } = dragEntryRef.current;
      const deltaY = startY - e.clientY;
      const newValue = Math.max(-3, Math.min(3, startValue + deltaY * 0.03));
      if (isMatrixB) {
        handleMatrixBEntryChange(row, col, newValue);
      } else {
        handleMatrixEntryChange(row, col, newValue);
      }
    }
  }, [handleMatrixEntryChange, handleMatrixBEntryChange]);

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
    isDraggingEntry.current = false;
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  }, []);

  const handleMouseDown = useCallback((e) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      isPanning.current = true;
      lastPos.current = { x: e.clientX, y: e.clientY };
    }
  }, []);

  const resetAll = useCallback(() => {
    setMatrix([[1, 0], [0, 1]]);
    setMatrixB([[1, 0], [0, 1]]);
    setSelectedPreset('identity');
    setRotationAngle(45);
    setScaleX(2);
    setScaleY(1);
    setShearK(0.5);
    setZoom(DEFAULT_ZOOM);
    setPan({ x: 0, y: 0 });
    setAnimProgress(1);
    setComposeOrder('AB');
    setComposeAnimStep(0);
  }, []);

  return (
    <div className="h-full flex flex-col overflow-hidden relative">
      {/* Top Control Bar */}
      <LessonToolbar>
        {/* Zoom */}
        <div className="flex items-center gap-1">
          <IconButton onClick={() => handleZoomChange(-1)} title="Zoom Out" icon={ZoomOut} />
          <input type="range" min={MIN_ZOOM} max={MAX_ZOOM} value={zoom} onChange={e => setZoom(parseInt(e.target.value))} className="w-24 h-2 rounded-lg appearance-none cursor-pointer" style={{ accentColor: 'var(--color-accent)' }} aria-label="Zoom" />
          <IconButton onClick={() => handleZoomChange(1)} title="Zoom In" icon={ZoomIn} />
          <ToolbarReadout>{zoom}px</ToolbarReadout>
          <IconButton onClick={() => { setZoom(DEFAULT_ZOOM); setPan({ x: 0, y: 0 }); }} title="Reset Position" icon={Move} />
        </div>

        <ToolbarSpacer />

        {/* Presets */}
        <div className="flex items-center gap-1 flex-wrap">
          {[
            { key: 'identity', label: 'Identity' },
            { key: 'rotate', label: 'Rotate', tooltip: 'Spins space without stretching' },
            { key: 'stretch', label: 'Stretch', tooltip: 'Scales horizontally or vertically' },
            { key: 'shear', label: 'Shear', tooltip: 'Slants horizontal lines sideways' },
            { key: 'reflectX', label: 'Flip ↑↓', tooltip: 'Reflects over x-axis (top↔bottom)' },
            { key: 'reflectY', label: 'Flip ←→', tooltip: 'Reflects over y-axis (left↔right)' },
            { key: 'reflectDiag', label: 'Flip ↔', tooltip: 'Reflects over the diagonal line y=x' },
          ].map(preset => (
            <button key={preset.key} onClick={() => applyPreset(preset.key)} title={preset.tooltip || preset.label}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg transition-all duration-150"
              style={selectedPreset === preset.key ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' } : { backgroundColor: 'var(--color-paper-2)', color: 'var(--color-ink-2)' }}>
              {preset.label}
            </button>
          ))}
        </div>

        {/* Toggles */}
        <div className="flex items-center gap-1.5">
          <ToggleChip active={learnMode} onClick={() => setLearnMode(!learnMode)}>Learn</ToggleChip>
          {composeAllowed && <ToggleChip active={showCompose} onClick={() => setShowCompose(!showCompose)}>Compose</ToggleChip>}
        </div>

        <IconButton onClick={resetAll} title="Reset All" icon={RotateCcw} />
      </LessonToolbar>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Step Panel */}
        {learnMode && (
          <StepCard steps={steps} current={currentStep} onChange={setCurrentStep} gradient={STEP_GRADIENT} onFinish={() => setQuizOpen(true)}>
            <QuickTip
              tip={quickTip && { ...quickTip, presets: quickTip.presets.map(key => ({ key, label: PRESET_LABELS[key] })) }}
              visible={quickTipVisible}
              onHide={() => setQuickTipVisible(false)}
              onShow={() => setQuickTipVisible(true)}
              onTry={applyPreset}
              activeKey={activePresetForTip}
            />
          </StepCard>
        )}

        {/* Canvas + Right Panel */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Main Canvas */}
          <div className="flex-1 min-h-0 min-w-0 relative">
            <div ref={canvasRef} className="w-full h-full select-none" style={{ backgroundColor: 'var(--color-paper)', touchAction: 'none', minHeight: '500px', userSelect: 'none', WebkitUserSelect: 'none' }}
              onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
              {(() => {
                let displayMatrix = showCompose ? composedMatrix : matrix;
                let showOverlay = false;
                
                if (animationPhase === 1) {
                  const firstM = composeOrder === 'AB' ? matrixB : matrix;
                  const inStageOne = animationProgress < 0.5;
                  const startM = inStageOne ? [[1, 0], [0, 1]] : firstM;
                  const endM = inStageOne ? firstM : composedMatrix;
                  const t = inStageOne ? animationProgress * 2 : (animationProgress - 0.5) * 2;
                  const easeT = t * t * (3 - 2 * t);
                  displayMatrix = [
                    [startM[0][0] + (endM[0][0] - startM[0][0]) * easeT, startM[0][1] + (endM[0][1] - startM[0][1]) * easeT],
                    [startM[1][0] + (endM[1][0] - startM[1][0]) * easeT, startM[1][1] + (endM[1][1] - startM[1][1]) * easeT],
                  ];
                  showOverlay = !inStageOne;
                }
                
                return (
                  <TransformGrid
                    matrix={displayMatrix}
                    animProgress={animProgress}
                    showGrid={showGrid}
                    showBasis={showBasis}
                    showShape={showShape}
                    zoom={zoom}
                    pan={pan}
                    onZoomChange={handleZoomChange}
                    onBasisDrag={handleBasisDrag}
                    interactive={!showCompose && animationPhase === 0}
                    overlayMatrix={showOverlay ? (composeOrder === 'AB' ? matrixB : matrix) : 0}
                    overlayOpacity={showOverlay ? 0.4 : 0}
                  />
                );
              })()}
            </div>

            {/* Preset Sliders */}
            {selectedPreset === 'rotate' && (
              <div className="absolute top-3 left-3 p-3 rounded-xl max-w-[200px]" style={{ backgroundColor: 'color-mix(in oklch, var(--color-paper) 92%, transparent)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', border: '1px solid var(--color-rule)' }}>
                <div className="text-xs font-semibold mb-2" style={{ color: 'var(--color-ink)' }}>Angle</div>
                <input type="range" min="0" max="360" value={rotationAngle} onChange={e => { const angle = parseInt(e.target.value); setRotationAngle(angle); applyPreset('rotate', { angle, instant: true }); }} className="w-full h-2 rounded-lg" style={{ accentColor: 'var(--color-accent)' }} />
                <div className="text-center text-sm font-mono font-semibold mt-1" style={{ color: 'var(--color-accent)' }}>{rotationAngle}°</div>
              </div>
            )}

            {selectedPreset === 'stretch' && (
              <div className="absolute top-3 left-3 p-3 rounded-xl max-w-[200px]" style={{ backgroundColor: 'color-mix(in oklch, var(--color-paper) 92%, transparent)', backdropFilter: 'blur(12px)', border: '1px solid var(--color-rule)' }}>
                <div className="text-xs font-semibold mb-2" style={{ color: 'var(--color-ink)' }}>Stretch</div>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--color-muted)' }}>
                      <span>sx (horizontal)</span><span className="font-mono font-semibold" style={{ color: 'var(--color-red)' }}>{scaleX.toFixed(1)}</span>
                    </div>
                    <input type="range" min="-2" max="3" step="0.1" value={scaleX} onChange={e => { const sx = parseFloat(e.target.value); setScaleX(sx); applyPreset('stretch', { sx, instant: true }); }} className="w-full h-2 rounded-lg" style={{ accentColor: 'var(--color-red)' }} />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--color-muted)' }}>
                      <span>sy (vertical)</span><span className="font-mono font-semibold" style={{ color: 'var(--color-emerald)' }}>{scaleY.toFixed(1)}</span>
                    </div>
                    <input type="range" min="-2" max="3" step="0.1" value={scaleY} onChange={e => { const sy = parseFloat(e.target.value); setScaleY(sy); applyPreset('stretch', { sy, instant: true }); }} className="w-full h-2 rounded-lg" style={{ accentColor: 'var(--color-emerald)' }} />
                  </div>
                </div>
                <div className="text-xs text-center mt-2" style={{ color: 'var(--color-muted)' }}>det = {(scaleX * scaleY).toFixed(2)}</div>
              </div>
            )}

            {selectedPreset === 'shear' && (
              <div className="absolute top-3 left-3 p-3 rounded-xl max-w-[200px]" style={{ backgroundColor: 'color-mix(in oklch, var(--color-paper) 92%, transparent)', backdropFilter: 'blur(12px)', border: '1px solid var(--color-rule)' }}>
                <div className="text-xs font-semibold mb-2" style={{ color: 'var(--color-ink)' }}>Shear (k)</div>
                <input type="range" min="-2" max="2" step="0.1" value={shearK} onChange={e => { const k = parseFloat(e.target.value); setShearK(k); applyPreset('shear', { k, instant: true }); }} className="w-full h-2 rounded-lg" style={{ accentColor: 'var(--color-accent)' }} />
                <div className="text-center text-sm font-mono font-semibold mt-1" style={{ color: 'var(--color-accent)' }}>k = {shearK.toFixed(1)}</div>
                <div className="text-xs text-center mt-1" style={{ color: 'var(--color-muted)' }}>det = 1.00 (area preserved)</div>
              </div>
            )}

            {/* Compose 3-Panel View */}
            {showCompose && (
              <div className="absolute bottom-3 left-3 right-3 p-4 rounded-xl" style={{ backgroundColor: 'color-mix(in oklch, var(--color-paper) 96%, transparent)', backdropFilter: 'blur(16px)', border: '1px solid var(--color-rule)', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}>
                {/* Header with Order Toggle and View Controls */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>Compose</span>
                    <div className="flex items-center bg-black/5 rounded-lg p-0.5">
                      <button
                        onClick={() => setComposeOrder('AB')}
                        className="px-2.5 py-1 text-xs font-bold rounded-md transition-all duration-200"
                        style={composeOrder === 'AB' ? { backgroundColor: 'var(--color-accent)', color: 'white' } : { backgroundColor: 'transparent', color: 'var(--color-muted)' }}
                      >
                        A × B
                      </button>
                      <button
                        onClick={() => setComposeOrder('BA')}
                        className="px-2.5 py-1 text-xs font-bold rounded-md transition-all duration-200"
                        style={composeOrder === 'BA' ? { backgroundColor: 'var(--color-accent)', color: 'white' } : { backgroundColor: 'transparent', color: 'var(--color-muted)' }}
                      >
                        B × A
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* View Mode Toggle */}
                    <div className="flex items-center bg-black/5 rounded-lg p-0.5">
                      <button
                        onClick={() => setComposeViewMode('preview')}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md transition-all duration-200"
                        style={composeViewMode === 'preview' ? { backgroundColor: 'var(--color-accent)', color: 'white' } : { backgroundColor: 'transparent', color: 'var(--color-muted)' }}
                      >
                        Preview
                      </button>
                      <button
                        onClick={playAnimation}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md transition-all duration-200 flex items-center gap-1"
                        style={animationPhase > 0 ? { backgroundColor: 'var(--color-accent)', color: 'white' } : { backgroundColor: 'transparent', color: 'var(--color-muted)' }}
                      >
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        Animate
                      </button>
                    </div>
                    {/* Step Animation Indicator */}
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <div className={`px-2 py-0.5 rounded-full font-semibold transition-all ${animationPhase === 1 && animationProgress < 0.5 ? 'ring-2 ring-offset-1 animate-pulse' : ''}`}
                          style={{ backgroundColor: 'rgba(139,92,246,0.2)', color: '#8B5CF6', ringColor: '#8B5CF6' }}>
                          1. {composeOrder === 'AB' ? 'B' : 'A'} first
                        </div>
                        <svg className="w-3 h-3" style={{ color: 'var(--color-muted)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                        <div className={`px-2 py-0.5 rounded-full font-semibold transition-all ${animationPhase === 1 && animationProgress >= 0.5 ? 'ring-2 ring-offset-1 animate-pulse' : ''}`}
                          style={{ backgroundColor: 'rgba(245,158,11,0.2)', color: '#B45309', ringColor: '#F59E0B' }}>
                          2. then {composeOrder === 'AB' ? 'A' : 'B'}
                        </div>
                        <svg className="w-3 h-3" style={{ color: 'var(--color-muted)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                        <div className={`px-2 py-0.5 rounded-full font-semibold transition-all ${animationPhase === 2 ? 'ring-2 ring-offset-1' : ''}`}
                          style={{ backgroundColor: 'rgba(126,211,33,0.2)', color: '#4D7C0F', ringColor: 'var(--color-emerald)' }}>
                          = {composeOrder}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs font-mono px-2 py-1 rounded-lg" style={{ backgroundColor: Math.abs(detCompose) < 1e-10 ? 'rgba(220,53,69,0.15)' : detCompose > 0 ? 'rgba(126,211,33,0.15)' : 'rgba(220,53,69,0.15)', color: Math.abs(detCompose) < 1e-10 ? '#DC3749' : detCompose > 0 ? 'var(--color-emerald)' : '#DC3749' }}>
                      det = {detCompose.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Matrices */}
                <div className="flex items-center justify-center gap-2 text-base font-bold" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
                  <div className={`px-2 py-1 rounded-lg transition-all duration-300 ${animationPhase === 1 && animationProgress >= 0.5 ? 'ring-2 ring-offset-1 ring-amber-500 bg-amber-500/10 scale-110' : ''}`}>
                    <Matrix matrix={composeOrder === 'AB' ? matrix : matrixB} name={composeOrder === 'AB' ? 'A' : 'B'} />
                  </div>
                  <span className="mx-1 text-lg" style={{ color: 'var(--color-muted)' }}>×</span>
                  <div className={`px-2 py-1 rounded-lg transition-all duration-300 ${animationPhase === 1 && animationProgress < 0.5 ? 'ring-2 ring-offset-1 ring-purple-500 bg-purple-500/10 scale-110' : ''}`}>
                    <Matrix matrix={composeOrder === 'AB' ? matrixB : matrix} name={composeOrder === 'AB' ? 'B' : 'A'} />
                  </div>
                  <span className="mx-2 text-lg" style={{ color: 'var(--color-muted)' }}>=</span>
                  <Matrix matrix={composedMatrix} name={composeOrder} />
                </div>

                {/* B Inputs */}
                <div className="mt-3 pt-3 border-t" style={{ borderColor: 'var(--color-rule)' }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>Edit Matrix B</span>
                    <div className="flex gap-1">
                      {[
                        { key: 'identity', label: 'Identity', color: '#6B7280' },
                        { key: 'rotate', label: 'Rotate 45°', color: '#8B5CF6' },
                        { key: 'stretch', label: 'Stretch', color: '#F59E0B' },
                        { key: 'shear', label: 'Shear', color: '#EC4899' },
                      ].map(preset => (
                        <button
                          key={preset.key}
                          onClick={() => {
                            let m;
                            switch (preset.key) {
                              case 'identity': m = [[1, 0], [0, 1]]; break;
                              case 'rotate': m = rotationMatrix(45); break;
                              case 'stretch': m = [[2, 0], [0, 1]]; break;
                              case 'shear': m = shearMatrix(0.5); break;
                              default: m = [[1, 0], [0, 1]];
                            }
                            setMatrixB(m);
                          }}
                          className="px-2 py-1 text-xs font-medium rounded-md transition-all hover:scale-105"
                          style={{ backgroundColor: `${preset.color}15`, color: preset.color, border: `1px solid ${preset.color}30` }}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 max-w-[200px] mx-auto">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold w-4" style={{ color: '#F59E0B' }}>w</span>
                      <input
                        type="number"
                        step="0.1"
                        value={matrixB[0][0].toFixed(2)}
                        onChange={e => handleMatrixBEntryChange(0, 0, parseFloat(e.target.value) || 0)}
                        className="flex-1 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
                        style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: '#F59E0B' }}
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold w-4" style={{ color: '#EC4899' }}>x</span>
                      <input
                        type="number"
                        step="0.1"
                        value={matrixB[0][1].toFixed(2)}
                        onChange={e => handleMatrixBEntryChange(0, 1, parseFloat(e.target.value) || 0)}
                        className="flex-1 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
                        style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: '#EC4899' }}
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold w-4" style={{ color: '#F59E0B' }}>y</span>
                      <input
                        type="number"
                        step="0.1"
                        value={matrixB[1][0].toFixed(2)}
                        onChange={e => handleMatrixBEntryChange(1, 0, parseFloat(e.target.value) || 0)}
                        className="flex-1 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
                        style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: '#F59E0B' }}
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold w-4" style={{ color: '#EC4899' }}>z</span>
                      <input
                        type="number"
                        step="0.1"
                        value={matrixB[1][1].toFixed(2)}
                        onChange={e => handleMatrixBEntryChange(1, 1, parseFloat(e.target.value) || 0)}
                        className="flex-1 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
                        style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: '#EC4899' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Formula */}
                <div className="text-xs text-center mt-3 pt-2 border-t" style={{ borderColor: 'var(--color-rule)', color: 'var(--color-muted)' }}>
                  det(A×B) = det(A) × det(B) = {det.toFixed(2)} × {detB.toFixed(2)} = {detCompose.toFixed(2)}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel */}
          <div className="w-64 lg:w-72 flex-shrink-0 min-h-0 overflow-y-auto border-l" style={{ backgroundColor: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
            <div className="p-3 space-y-3">
              {/* Matrix with friendly labels */}
              <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                <PanelTitle className="mb-2">Matrix M</PanelTitle>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold w-4" style={{ color: 'var(--color-red)' }}>a</span>
                    <input type="number" step="0.1" value={matrix[0][0].toFixed(2)} onChange={e => handleMatrixEntryChange(0, 0, parseFloat(e.target.value) || 0)}
                      className="flex-1 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
                      style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: 'var(--color-red)' }} />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold w-4" style={{ color: 'var(--color-emerald)' }}>b</span>
                    <input type="number" step="0.1" value={matrix[0][1].toFixed(2)} onChange={e => handleMatrixEntryChange(0, 1, parseFloat(e.target.value) || 0)}
                      className="flex-1 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
                      style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: 'var(--color-emerald)' }} />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold w-4" style={{ color: 'var(--color-red)' }}>c</span>
                    <input type="number" step="0.1" value={matrix[1][0].toFixed(2)} onChange={e => handleMatrixEntryChange(1, 0, parseFloat(e.target.value) || 0)}
                      className="flex-1 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
                      style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: 'var(--color-red)' }} />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold w-4" style={{ color: 'var(--color-emerald)' }}>d</span>
                    <input type="number" step="0.1" value={matrix[1][1].toFixed(2)} onChange={e => handleMatrixEntryChange(1, 1, parseFloat(e.target.value) || 0)}
                      className="flex-1 px-2 py-1.5 text-sm text-center rounded-lg font-mono outline-none"
                      style={{ backgroundColor: 'var(--color-paper)', border: '1px solid var(--color-rule)', color: 'var(--color-emerald)' }} />
                  </div>
                </div>
                <div className="text-xs text-center mt-2 flex items-center justify-center gap-1" style={{ color: 'var(--color-muted)' }}>
                  <span>Or drag the tips of î and ĵ on the grid</span>
                </div>
              </div>

              {/* Determinant */}
              <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                <PanelTitle className="mb-1">Determinant</PanelTitle>
                <div className="text-center py-2 rounded-xl font-mono font-bold text-lg"
                  style={{ backgroundColor: Math.abs(det) < 1e-10 ? 'rgba(220,53,69,0.1)' : det > 0 ? 'rgba(126,211,33,0.15)' : 'rgba(220,53,69,0.15)', color: Math.abs(det) < 1e-10 ? '#DC3749' : det > 0 ? 'var(--color-emerald)' : '#DC3749', border: `2px solid ${Math.abs(det) < 1e-10 ? 'rgba(220,53,69,0.3)' : det > 0 ? 'rgba(126,211,33,0.3)' : 'rgba(220,53,69,0.3)'}` }}>
                  |det| = {Math.abs(det).toFixed(3)}
                </div>
                <div className="text-xs text-center mt-2" style={{ color: 'var(--color-muted)' }}>
                  {Math.abs(det) < 1e-10 ? 'Zero — space is flattened!' : det > 0 ? `Area × ${Math.abs(det).toFixed(2)}` : `Area × ${Math.abs(det).toFixed(2)} + flipped`}
                </div>
              </div>

              {/* Type */}
              <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                <PanelTitle className="mb-1">Type</PanelTitle>
                <div className="text-center py-2 rounded-xl font-semibold" style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}>{transformType}</div>
              </div>

              {/* Basis Vectors */}
              <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                <PanelTitle className="mb-2">Basis Vectors</PanelTitle>
                <div className="space-y-1.5 text-sm font-mono">
                  <div className="flex items-center gap-2 p-1.5 rounded-lg" style={{ backgroundColor: 'var(--color-paper)' }}>
                    <span className="font-bold" style={{ color: 'var(--color-red)' }}>î</span>
                    <span style={{ color: 'var(--color-muted)' }}>→</span>
                    <span style={{ color: 'var(--color-ink)' }}>[{matrix[0][0].toFixed(2)}, {matrix[1][0].toFixed(2)}]</span>
                  </div>
                  <div className="flex items-center gap-2 p-1.5 rounded-lg" style={{ backgroundColor: 'var(--color-paper)' }}>
                    <span className="font-bold" style={{ color: 'var(--color-emerald)' }}>ĵ</span>
                    <span style={{ color: 'var(--color-muted)' }}>→</span>
                    <span style={{ color: 'var(--color-ink)' }}>[{matrix[0][1].toFixed(2)}, {matrix[1][1].toFixed(2)}]</span>
                  </div>
                </div>
              </div>

              {/* Invertible */}
              <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                <PanelTitle className="mb-1">Invertible</PanelTitle>
                <div className="text-center py-2 rounded-xl font-semibold"
                  style={{ backgroundColor: invertible ? 'rgba(126,211,33,0.15)' : 'rgba(220,53,69,0.15)', color: invertible ? 'var(--color-emerald)' : '#DC3749', border: invertible ? '2px solid rgba(126,211,33,0.3)' : '2px solid rgba(220,53,69,0.3)' }}>
                  {invertible ? '✓ Yes' : '✗ No'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom hint bar */}
      <HintBar hints={['Drag the tips of î and ĵ', 'Type values in the panel', 'Scroll to zoom', 'Alt+drag to pan']} />
      {quizOpen && <ModuleQuiz questions={QUIZ} onClose={() => setQuizOpen(false)} />}
    </div>
  );
}