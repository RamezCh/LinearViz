// Top control bar shared by every lesson. Put left-side controls first,
// then <ToolbarSpacer />, then right-side controls.
export function LessonToolbar({ children }) {
  return (
    <div
      className="flex items-center gap-2 px-3 py-2 border-b flex-shrink-0 flex-wrap"
      style={{ backgroundColor: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}
    >
      {children}
    </div>
  );
}

export function ToolbarSpacer() {
  return <div className="flex-1" />;
}

export function ToolbarReadout({ children }) {
  return (
    <div
      className="px-2 py-0.5 rounded-lg text-xs font-semibold min-w-[48px] text-center"
      style={{ backgroundColor: 'var(--color-paper-2)', color: 'var(--color-ink)', fontFamily: 'var(--font-mono)' }}
    >
      {children}
    </div>
  );
}
