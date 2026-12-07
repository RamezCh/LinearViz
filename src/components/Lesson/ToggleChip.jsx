// On/off toolbar toggle with a tick when active (Learn, Sum, Angle, Compose...).
export default function ToggleChip({ active, onClick, children, activeColor = 'var(--color-accent)', title }) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className="px-3 py-1 text-xs font-semibold rounded-lg border transition-all duration-150"
      style={active
        ? { backgroundColor: activeColor, color: 'var(--color-paper)', borderColor: activeColor }
        : { backgroundColor: 'var(--color-paper)', color: 'var(--color-ink-2)', borderColor: 'var(--color-rule)' }}
    >
      {active ? '✓ ' : ''}{children}
    </button>
  );
}
