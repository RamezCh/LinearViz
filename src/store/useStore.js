import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const COUNT = 9;
const perModule = (f) => Object.fromEntries(Array.from({ length: COUNT }, (_, i) => [i + 1, f(i + 1)]));

const freshProgress = () => ({
  currentModule: 1,
  moduleProgress: perModule(() => ({ completed: false })),
  unlockedModules: perModule((id) => id === 1),
  // Per module: { step, done: [step indexes] }
  lessonState: {},
});

export const useStore = create(
  persist(
    (set) => ({
      ...freshProgress(),
      darkMode: window.matchMedia('(prefers-color-scheme: dark)').matches, // until the learner chooses
      sidebarCollapsed: false,

      setCurrentModule: (id) => set((s) => (s.unlockedModules[id] ? { currentModule: id } : {})),

      setLessonStep: (id, step) => set((s) => ({
        lessonState: { ...s.lessonState, [id]: { step, done: s.lessonState[id]?.done ?? [] } },
      })),
      markStepDone: (id, step) => set((s) => {
        const cur = s.lessonState[id] ?? { step, done: [] };
        if (cur.done.includes(step)) return {};
        return { lessonState: { ...s.lessonState, [id]: { ...cur, done: [...cur.done, step] } } };
      }),

      // Called when the quiz is passed: completes the module and opens the next one.
      completeCurrentModule: () => set((s) => {
        const id = s.currentModule;
        return {
          moduleProgress: { ...s.moduleProgress, [id]: { completed: true } },
          unlockedModules: id < COUNT ? { ...s.unlockedModules, [id + 1]: true } : s.unlockedModules,
        };
      }),

      resetProgress: () => set(freshProgress()),
      toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    {
      name: 'linearvis-storage',
      // v1 reordered the curriculum (span moved to 2, etc.). Move saved progress
      // to each module's new number so nobody loses what they completed.
      version: 1,
      migrate: (persisted, version) => {
        if (!persisted || version >= 1) return persisted;
        const OLD_TO_NEW = { 1: 1, 2: 3, 3: 4, 4: 5, 5: 6, 6: 2, 7: 8, 8: 7, 9: 9 };
        const remap = (obj = {}) => Object.fromEntries(
          Object.entries(obj).map(([k, v]) => [OLD_TO_NEW[k] ?? k, v])
        );
        const unlocked = remap(persisted.unlockedModules);
        // Unlocking is sequential: everything up to the furthest unlocked module stays open.
        const furthest = Math.max(1, ...Object.keys(unlocked).filter(k => unlocked[k]).map(Number));
        return {
          ...persisted,
          moduleProgress: remap(persisted.moduleProgress),
          unlockedModules: perModule((id) => id <= furthest),
          currentModule: OLD_TO_NEW[persisted.currentModule] ?? 1,
        };
      },
      partialize: ({ currentModule, moduleProgress, lessonState, unlockedModules, darkMode, sidebarCollapsed }) =>
        ({ currentModule, moduleProgress, lessonState, unlockedModules, darkMode, sidebarCollapsed }),
    }
  )
);
