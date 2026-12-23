import { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Lock, Map, Menu, X } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useDialog } from '../Lesson/useDialog';
import { modules } from '../../data/modules';

// One module: number, title, how far the learner is, and what a locked one needs.
function ModuleRow({ mod, onPick }) {
  const current = useStore((s) => s.currentModule === mod.id);
  const open = useStore((s) => Boolean(s.unlockedModules[mod.id]));
  const nextUp = useStore((s) => !s.unlockedModules[mod.id] && Boolean(s.unlockedModules[mod.id - 1]));
  const completed = useStore((s) => Boolean(s.moduleProgress[mod.id]?.completed));
  const done = useStore((s) => s.lessonState[mod.id]?.done.length ?? 0);
  const tasks = mod.steps.length - 1; // the last step is free exploration

  return (
    <button
      onClick={() => onPick(mod.id)}
      disabled={!open}
      aria-current={current ? 'page' : undefined}
      title={open ? mod.description : `Pass the quiz of module ${mod.id - 1} first`}
      className="row w-full text-left p-2.5 rounded-lg flex items-center gap-3"
      style={{ backgroundColor: current ? 'color-mix(in oklch, var(--color-accent) 12%, transparent)' : undefined }}
    >
      <span className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center font-bold text-sm font-mono"
        style={open
          ? { backgroundColor: mod.color, color: '#14100c' }
          : { backgroundColor: 'var(--color-paper-3)', color: 'var(--color-muted)' }}>
        {mod.id}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium leading-snug" style={{ color: open ? 'var(--color-ink)' : 'var(--color-muted)' }}>{mod.title}</span>
        {nextUp && <span className="block text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>Pass quiz {mod.id - 1} to unlock</span>}
        {open && !completed && done > 0 && (
          <span className="flex items-center gap-2 mt-1">
            <span className="flex-1 h-1 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-rule)' }}>
              <span className="block h-full rounded-full" style={{ width: `${Math.min(100, (100 * done) / tasks)}%`, backgroundColor: 'var(--color-emerald)' }} />
            </span>
            <span className="text-xs" style={{ color: 'var(--color-muted)' }}>{done}/{tasks}<span className="sr-only"> tasks done</span></span>
          </span>
        )}
      </span>
      {!open && <><Lock className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--color-muted)' }} aria-hidden="true" /><span className="sr-only">Locked</span></>}
      {completed && <><Check className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--color-emerald)' }} aria-hidden="true" /><span className="sr-only">Completed</span></>}
    </button>
  );
}

function ModuleList({ onPick, onShowMap }) {
  return (
    <>
      <nav aria-label="Modules" className="space-y-1">
        {modules.map((mod) => <ModuleRow key={mod.id} mod={mod} onPick={onPick} />)}
      </nav>
      <div className="mt-3 pt-3 border-t" style={{ borderColor: 'var(--color-rule)' }}>
        <button onClick={onShowMap} title="How the modules build on each other (M)" className="row w-full text-left p-2.5 rounded-lg flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--color-paper-3)', color: 'var(--color-accent)' }}>
            <Map className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium" style={{ color: 'var(--color-ink)' }}>Concept Map</span>
        </button>
      </div>
    </>
  );
}

// Module list as a drawer, for phones and tablets.
function Drawer({ onClose, onPick, onShowMap }) {
  const ref = useDialog(true, onClose);
  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <div className="veil absolute inset-0" onClick={onClose} />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Modules"
        className="slide-from-left absolute left-0 top-0 bottom-0 w-72 flex flex-col outline-none"
        style={{ backgroundColor: 'var(--color-paper)', boxShadow: 'var(--shadow-xl)' }}>
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--color-rule)' }}>
          <h2 className="font-bold" style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-display)' }}>Modules</h2>
          <button onClick={onClose} aria-label="Close" className="row p-2 rounded-lg" style={{ color: 'var(--color-neutral)' }}><X className="w-5 h-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-3"><ModuleList onPick={onPick} onShowMap={onShowMap} /></div>
      </div>
    </div>
  );
}

export function Sidebar({ onShowMap }) {
  const setCurrentModule = useStore((s) => s.setCurrentModule);
  const collapsed = useStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useStore((s) => s.toggleSidebar);
  const [drawer, setDrawer] = useState(false);

  return (
    <>
      <button onClick={() => setDrawer(true)}
        className="lift lg:hidden fixed z-[55] flex items-center gap-1.5 px-3 h-10 rounded-xl text-sm font-bold"
        style={{ top: '0.6rem', left: '7.75rem', backgroundColor: 'var(--color-paper-2)', color: 'var(--color-accent)' }}>
        <Menu className="w-4 h-4" aria-hidden="true" /> Modules
      </button>
      {drawer && (
        <Drawer
          onClose={() => setDrawer(false)}
          onPick={(id) => { setCurrentModule(id); setDrawer(false); }}
          onShowMap={() => { setDrawer(false); onShowMap(); }}
        />
      )}

      <aside className={`${collapsed ? 'w-12' : 'w-60'} hidden lg:block border-r overflow-y-auto flex-shrink-0`}
        style={{ backgroundColor: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
        {collapsed ? (
          <div className="py-3 flex justify-center">
            <button onClick={toggleSidebar} aria-label="Show modules" title="Show modules" className="row p-2 rounded-lg" style={{ color: 'var(--color-neutral)' }}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="p-3">
            <div className="flex items-center justify-between mb-1 pl-2">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--color-neutral)' }}>Modules</h2>
              <button onClick={toggleSidebar} aria-label="Hide modules" title="Hide modules, for a wider canvas" className="row p-2 rounded-lg" style={{ color: 'var(--color-neutral)' }}>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
            <ModuleList onPick={setCurrentModule} onShowMap={onShowMap} />
          </div>
        )}
      </aside>
    </>
  );
}
