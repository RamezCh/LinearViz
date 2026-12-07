// Small square toolbar button (zoom, pan reset, reset all).
export default function IconButton({ onClick, title, icon: Icon, className = '', children }) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`p-1.5 rounded-lg transition-all duration-150 ${className}`}
      style={{ color: 'var(--color-muted)', backgroundColor: 'transparent' }}
      onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--color-paper-2)'; }}
      onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
    >
      {Icon ? <Icon className="w-4 h-4" /> : children}
    </button>
  );
}
