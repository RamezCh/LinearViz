// Standard lesson layout: toolbar, step bar, canvas with panel, hint bar.
// The panel sits right of the canvas, or below it on phones.
export default function LessonFrame({ toolbar, step, panel, hints, overlay, children, panelClassName = 'md:w-72 lg:w-80' }) {
  return (
    <div className="h-full flex flex-col overflow-hidden relative">
      {toolbar}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {step}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 min-w-0 relative">{children}</div>
          {panel && (
            <div
              className={`${panelClassName} w-full max-h-[42%] md:max-h-none flex-shrink-0 min-h-0 overflow-y-auto overflow-x-hidden border-t md:border-t-0 md:border-l`}
              style={{ backgroundColor: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}
            >
              <div className="p-3 space-y-3">{panel}</div>
            </div>
          )}
        </div>
      </div>
      {hints}
      {overlay}
    </div>
  );
}
