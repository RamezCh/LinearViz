// A card in the right-hand panel, with an optional small uppercase title.
export function PanelTitle({ children, className = 'mb-2' }) {
  return (
    <div
      className={`font-semibold text-xs ${className}`}
      style={{ color: 'var(--color-neutral)', textTransform: 'uppercase', letterSpacing: '0.07em' }}
    >
      {children}
    </div>
  );
}

export default function PanelCard({ title, titleClassName, children, className = '' }) {
  return (
    <div className={`p-3 rounded-xl ${className}`} style={{ backgroundColor: 'var(--color-paper-2)' }}>
      {title && <PanelTitle className={titleClassName}>{title}</PanelTitle>}
      {children}
    </div>
  );
}
