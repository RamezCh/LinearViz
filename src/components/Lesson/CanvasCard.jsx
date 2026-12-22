// Frosted card floating over the canvas (legends, readouts).
export default function CanvasCard({ children, className = 'top-3 left-3', style }) {
  return (
    <div
      className={`absolute rounded-xl p-3 ${className}`}
      style={{
        backgroundColor: 'color-mix(in oklch, var(--color-paper) 90%, transparent)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid var(--color-rule)',
        boxShadow: 'var(--shadow-md)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}
