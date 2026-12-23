import { useEffect, Suspense, lazy, useState } from 'react';
import { useStore } from './store/useStore';
import { Navbar } from './components/Shell/Navbar';
import { Sidebar } from './components/Shell/Sidebar';
import NotationPanel from './components/NotationPanel/NotationPanel';
import ConceptMap from './components/Shell/ConceptMap';
import ModuleErrorBoundary from './components/Shell/ModuleErrorBoundary';
import { modules } from './data/modules';

const load = {
  1: () => import('./modules/01-vectors/VectorsModule'),
  2: () => import('./modules/02-span/SpanModule'),
  3: () => import('./modules/03-transformations/TransformationsModule'),
  4: () => import('./modules/04-matrices/MatricesModule'),
  5: () => import('./modules/05-determinants/DeterminantsLesson'),
  6: () => import('./modules/06-systems/SystemsLesson'),
  7: () => import('./modules/07-projections/ProjectionsLesson'),
  8: () => import('./modules/08-eigenvectors/EigenvectorsLesson'),
  9: () => import('./modules/09-svd/SVDLesson'),
};

// After a new version is published, a tab that is still open asks for lesson
// files that no longer exist. Reload once to pick up the new version.
function reloadOnce(error) {
  const KEY = 'linearvis-reloaded-at';
  const last = Number(sessionStorage.getItem(KEY) ?? 0);
  if (Date.now() - last < 10_000) throw error; // did not help: show the error card
  sessionStorage.setItem(KEY, String(Date.now()));
  window.location.reload();
  return new Promise(() => {}); // keep the loading state until the page reloads
}
const lessons = Object.fromEntries(Object.entries(load).map(([id, f]) => [id, lazy(() => f().catch(reloadOnce))]));

function LoadingState() {
  return (
    <div className="h-full flex items-center justify-center" role="status" aria-label="Loading lesson">
      <div className="w-12 h-12 rounded-xl animate-pulse" style={{ backgroundColor: 'var(--color-rule)' }} />
    </div>
  );
}

export default function App() {
  const currentModule = useStore((s) => s.currentModule);
  const darkMode = useStore((s) => s.darkMode);
  const setCurrentModule = useStore((s) => s.setCurrentModule);
  const toggleDarkMode = useStore((s) => s.toggleDarkMode);
  const [open, setOpen] = useState(null); // 'symbols' | 'map' | null
  const title = modules[currentModule - 1].title;
  const Lesson = lessons[currentModule];

  // Shortcuts: 1-9 module, S symbols, M concept map, D dark mode. Steps use ← and → (StepCard).
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return;
      if (document.querySelector('[role="dialog"]')) return;
      const key = e.key.toLowerCase();
      if (key === 'd') toggleDarkMode();
      else if (key === 's') setOpen('symbols');
      else if (key === 'm') setOpen('map');
      else if (key >= '1' && key <= '9') setCurrentModule(Number(key));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleDarkMode, setCurrentModule]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    document.title = `${title} | LinearVis`;
    // Fetch the next lesson once this one has settled, so "Next" opens at once.
    const timer = setTimeout(() => load[currentModule + 1]?.().catch(() => {}), 3000);
    return () => clearTimeout(timer);
  }, [currentModule, title]);

  return (
    <div className="app-height flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--color-paper)' }}>
      <Navbar onOpenNotation={() => setOpen('symbols')} />
      <div className="flex flex-1 min-h-0 overflow-hidden" style={{ paddingTop: '3.75rem' }}>
        <Sidebar onShowMap={() => setOpen('map')} />
        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          <h1 className="sr-only">{title}</h1>
          <ModuleErrorBoundary moduleId={currentModule} title={title}>
            <Suspense fallback={<LoadingState />}>
              <Lesson />
            </Suspense>
          </ModuleErrorBoundary>
        </main>
      </div>
      {open === 'symbols' && <NotationPanel onClose={() => setOpen(null)} />}
      {open === 'map' && <ConceptMap onClose={() => setOpen(null)} />}
    </div>
  );
}
