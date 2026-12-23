// Small square toolbar button (zoom, pan reset, reset all).
export default function IconButton({ onClick, title, icon: Icon, className = '', children }) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`row p-2 rounded-lg ${className}`}
      style={{ color: 'var(--color-neutral)' }}
    >
      {Icon ? <Icon className="w-4 h-4" /> : children}
    </button>
  );
}
