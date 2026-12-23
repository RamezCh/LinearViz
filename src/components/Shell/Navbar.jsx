import { Sun, Moon, Book } from 'lucide-react';
import { useStore } from '../../store/useStore';

const button = 'lift flex items-center justify-center h-10 rounded-xl';
const look = { backgroundColor: 'var(--color-paper-2)', color: 'var(--color-accent)' };

export function Navbar({ onOpenNotation }) {
  const darkMode = useStore((s) => s.darkMode);
  const toggleDarkMode = useStore((s) => s.toggleDarkMode);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 border-b flex items-center justify-between px-[14px]"
      style={{ height: '3.75rem', backgroundColor: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}
    >
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.025em', color: 'var(--color-ink)' }}>
        LinearVis
      </span>
      <div className="flex items-center gap-2">
        <button onClick={onOpenNotation} className={`${button} gap-2 px-3`} style={look} title="Every symbol, explained (S)">
          <Book size={18} strokeWidth={1.75} aria-hidden="true" />
          <span className="text-sm font-semibold hidden sm:inline">Symbols</span>
          <span className="sr-only sm:hidden">Symbols</span>
        </button>
        <button onClick={toggleDarkMode} className={`${button} w-10`} style={look}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} title={`${darkMode ? 'Light' : 'Dark'} mode (D)`}>
          {darkMode ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
        </button>
      </div>
    </header>
  );
}
