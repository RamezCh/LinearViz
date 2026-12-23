import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Lock, Link2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { modules } from '../../data/modules';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

const bridgeData = {
  '1-2': { concept: 'Scaling and adding', connection: 'Combine scaled vectors to reach new points', keyInsight: 'c₁v + c₂w reaches the whole span' },
  '2-3': { concept: 'Basis vectors î and ĵ', connection: 'A matrix records where î and ĵ land', keyInsight: 'Move two arrows → move the whole plane' },
  '3-4': { concept: 'Two moves in a row', connection: 'Matrix multiplication chains transformations', keyInsight: 'AB = apply B first, then A' },
  '4-5': { concept: 'How much area changes', connection: 'The determinant measures the area scale of a matrix', keyInsight: '|det| = area scale factor' },
  '5-6': { concept: 'Reversible transformations', connection: 'A non-zero determinant means exactly one solution', keyInsight: 'det ≠ 0 → x = A⁻¹b' },
  '6-7': { concept: 'Closest instead of exact', connection: 'When b is out of reach, project it onto what you can reach', keyInsight: 'Shadow onto a line' },
  '7-8': { concept: 'Directions that stay put', connection: 'Some vectors keep their direction under a matrix', keyInsight: 'Av = λv' },
  '8-9': { concept: 'Perpendicular directions for any matrix', connection: 'SVD finds perpendicular input and output directions', keyInsight: 'A = UΣVᵀ' },
};

export default function ConceptBridgePanel({ isOpen, onClose, currentModule }) {
  const { setCurrentModule, unlockedModules } = useStore();

  const currentModuleData = modules.find((m) => m.id === currentModule);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)', backdropFilter: 'blur(8px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 20 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          role="dialog" aria-modal="true" aria-label="Concept map"
          className="max-w-4xl w-full max-h-full rounded-2xl overflow-y-auto"
          style={{ boxShadow: 'var(--shadow-xl)', backgroundColor: 'var(--color-paper)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6 lg:p-8">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
              <motion.div variants={itemVariants} className="text-center">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Link2 className="w-6 h-6" style={{ color: 'var(--color-accent)' }} />
                  <h2 className="text-2xl lg:text-3xl font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink)' }}>
                    Concept Map
                  </h2>
                </div>
                <p style={{ color: 'var(--color-muted)' }}>
                  {currentModuleData ? `You're in ${currentModuleData.title}. See how all concepts connect.` : 'See how all concepts connect together.'}
                </p>
              </motion.div>

              <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                {modules.slice(0, 9).map((mod) => {
                  const open = Boolean(unlockedModules[mod.id]);
                  return (
                    <motion.div
                      key={mod.id}
                      variants={itemVariants}
                      className={`rounded-xl p-3 text-center transition-all relative ${open ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                      title={open ? mod.description : `Locked: pass the quiz of module ${mod.id - 1} first`}
                      style={{
                        backgroundColor: mod.id === currentModule ? 'rgba(75,160,195,0.15)' : 'var(--color-paper-2)',
                        border: mod.id === currentModule ? '2px solid var(--color-accent)' : '1px solid var(--color-rule)',
                      }}
                      onClick={() => { if (open) { setCurrentModule(mod.id); onClose(); } }}
                      whileHover={open ? { scale: 1.05 } : undefined}
                    >
                      <div className="w-10 h-10 rounded-xl mx-auto mb-2 flex items-center justify-center font-bold text-lg" style={{ backgroundColor: mod.color, color: 'var(--color-paper)', fontFamily: 'var(--font-mono)' }}>
                        {mod.id}
                      </div>
                      {!open && <Lock className="w-3.5 h-3.5 absolute top-2 right-2" style={{ color: 'var(--color-muted)' }} />}
                      <p className="font-medium text-xs" style={{ color: 'var(--color-ink)' }}>{mod.title}</p>
                      <p className="text-xs mt-1" style={{ color: 'var(--color-muted)' }}>
                          {mod.description}
                        </p>
                    </motion.div>
                  );
                })}
              </div>

              {currentModuleData && currentModule < 9 && (
                <motion.div variants={itemVariants} className="rounded-xl p-5" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold" style={{ backgroundColor: currentModuleData.color, color: 'var(--color-paper)', fontFamily: 'var(--font-mono)' }}>
                      {currentModule}
                    </div>
                    <span className="font-semibold" style={{ color: 'var(--color-ink)' }}>{currentModuleData.title}</span>
                  </div>
                  <p className="text-sm mb-4" style={{ color: 'var(--color-muted)' }}>{currentModuleData.description}</p>
                  {bridgeData[`${currentModule}-${currentModule + 1}`] && (
                    <div className="flex items-center gap-3 p-3 rounded-lg" style={{ backgroundColor: 'rgba(75,160,195,0.08)' }}>
                      <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--color-accent)' }} />
                      <p className="text-sm" style={{ color: 'var(--color-accent)' }}>
                        Leads to {modules[currentModule].title}: {bridgeData[`${currentModule}-${currentModule + 1}`].connection.replace(/^./, c => c.toLowerCase())}.
                      </p>
                    </div>
                  )}
                </motion.div>
              )}

              <motion.div variants={itemVariants} className="flex justify-center pt-2">
                <button
                  onClick={onClose}
                  className="px-6 py-3 rounded-xl font-semibold shadow-lg transition-all"
                  style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}
                >
                  Close
                </button>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}