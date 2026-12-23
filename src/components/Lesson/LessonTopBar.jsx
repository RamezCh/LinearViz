import { ZoomIn, ZoomOut, Move, RotateCcw } from 'lucide-react';
import IconButton from './IconButton';
import ToggleChip from './ToggleChip';
import { LessonToolbar, ToolbarSpacer, ToolbarReadout } from './LessonToolbar';

// Standard top bar for a usePlane lesson: zoom, re-centre, extra controls, Learn, Reset.
export default function LessonTopBar({ plane, learnMode, onToggleLearn, onReset, children }) {
  return (
    <LessonToolbar>
      {plane && (
        <div className="flex items-center gap-1">
          <IconButton onClick={plane.zoomOut} title="Zoom Out" icon={ZoomOut} />
          <ToolbarReadout>{Math.round(plane.zoom * 100)}%</ToolbarReadout>
          <IconButton onClick={plane.zoomIn} title="Zoom In" icon={ZoomIn} />
          <IconButton onClick={plane.resetView} title="Reset view" icon={Move} />
        </div>
      )}
      <ToolbarSpacer />
      {children}
      <ToggleChip active={learnMode} onClick={onToggleLearn}>Learn</ToggleChip>
      {onReset && <IconButton onClick={onReset} title="Start this canvas over" icon={RotateCcw} />}
    </LessonToolbar>
  );
}
