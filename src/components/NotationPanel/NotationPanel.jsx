import { useState } from 'react';
import { X, Search, Book } from 'lucide-react';
import { useDialog } from '../Lesson/useDialog';
import { modules } from '../../data/modules';

// Every symbol the lessons use, in the module that introduces it.
const TERMS = {
  1: [
    ['a, b, v', 'Vector', 'An arrow with a length and a direction, written as two numbers.', '(3, 2) = 3 right, 2 up'],
    ['‖a‖', 'Length (magnitude)', 'How long the arrow is.', '‖(3, 4)‖ = √(3² + 4²) = 5'],
    ['c·a', 'Scaling', 'Multiply both numbers by c. A negative c flips the arrow.', '2·(3, 2) = (6, 4)'],
    ['a + b', 'Vector sum', 'Put b at the tip of a. In numbers: add the matching parts.', '(3, 2) + (1, −1) = (4, 1)'],
    ['a · b', 'Dot product', 'Multiply the matching parts and add. 0 means a right angle.', '(3, 2) · (1, −1) = 3 − 2 = 1'],
  ],
  2: [
    ['c₁v + c₂w', 'Linear combination', 'Scale two vectors, then add them.', '1·(2, 1) + 3·(−1, 1) = (−1, 4)'],
    ['span', 'Span', 'Every point you can reach with linear combinations.', 'One vector: a line. Two independent ones: the plane.'],
    ['independent', 'Linear independence', 'No vector is a combination of the others, so each adds a new direction.', '(1, 2) and (2, 4) are not independent'],
    ['basis', 'Basis', 'Independent vectors that reach everything, so each point has exactly one recipe.', 'î and ĵ'],
    ['î, ĵ', 'Standard basis', 'The arrows one step right and one step up.', 'î = (1, 0), ĵ = (0, 1)'],
  ],
  3: [
    ['M, A, B', 'Matrix', 'A box of numbers that moves the whole plane. Its columns say where î and ĵ land.', 'column 1 = where î lands'],
  ],
  4: [
    ['Mv', 'Matrix times vector', 'Where the matrix sends v.', 'x·(column 1) + y·(column 2)'],
    ['AB', 'Matrix product', 'One matrix that does B first, then A.', 'AB is usually not BA'],
    ['I', 'Identity matrix', 'The matrix that changes nothing.', 'AI = IA = A'],
  ],
  5: [
    ['det A', 'Determinant', 'How much A scales areas. Negative means it also flips the plane; 0 means it squashes it flat.', 'det = ad − bc'],
  ],
  6: [
    ['Ax = b', 'System of equations', 'Which x does A send to b?', 'two equations = two lines'],
    ['A⁻¹', 'Inverse', 'The matrix that undoes A. It exists when det A is not 0.', 'x = A⁻¹b'],
  ],
  7: [
    ['p', 'Projection', 'The shadow of b on a line: the point of the line closest to b.', 'p = (b·u / u·u) u'],
    ['e', 'Leftover (error)', 'What is left of b after removing its shadow. It is perpendicular to the line.', 'e = b − p'],
    ['q₁, q₂', 'Orthonormal basis', 'Perpendicular vectors of length 1.', 'like î and ĵ, but turned'],
  ],
  8: [
    ['v', 'Eigenvector', 'A vector that stays on its own line when the matrix acts on it.', 'Mv = λv'],
    ['λ', 'Eigenvalue ("lambda")', 'How much the eigenvector is stretched.', 'λ = 3: three times as long'],
  ],
  9: [
    ['A = UΣVᵀ', 'SVD', 'Any matrix as rotate (Vᵀ), stretch (Σ), rotate (U).', 'read from right to left'],
    ['σ₁, σ₂', 'Singular values ("sigma")', 'The stretches in Σ, biggest first.', 'longest and shortest radius of the ellipse'],
    ['Vᵀ', 'Transpose', 'Rows and columns swapped. For a rotation this is the opposite rotation.', '(a b; c d)ᵀ = (a c; b d)'],
  ],
};

const KEYS = [
  ['← →', 'Previous or next step'],
  ['Tab', 'Go to a handle on the canvas; the arrow keys then move it'],
  ['1 – 9', 'Open a module'],
  ['S', 'Symbols and words'],
  ['M', 'Concept map'],
  ['D', 'Light or dark mode'],
];

export default function NotationPanel({ onClose }) {
  const ref = useDialog(true, onClose);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const groups = modules
    .map(m => ({ ...m, terms: (TERMS[m.id] ?? []).filter(t => !q || t.some(x => x.toLowerCase().includes(q))) }))
    .filter(g => g.terms.length > 0);

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="veil absolute inset-0" onClick={onClose} />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Symbols and words"
        className="slide-from-right absolute right-0 top-0 bottom-0 w-full max-w-md flex flex-col outline-none"
        style={{ backgroundColor: 'var(--color-paper)', boxShadow: 'var(--shadow-xl)' }}>
            <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--color-rule)' }}>
              <div className="flex items-center gap-3">
                <Book className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />
                <h2 className="font-bold" style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-display)' }}>Symbols and words</h2>
              </div>
              <button onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ color: 'var(--color-neutral)' }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b relative" style={{ borderColor: 'var(--color-rule)' }}>
              <Search className="absolute left-7 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--color-neutral)' }} />
              <input type="text" placeholder="Search a symbol or word" aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm"
                style={{ backgroundColor: 'var(--color-paper-2)', border: '1px solid var(--color-rule)', color: 'var(--color-ink)' }} />
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {groups.map(g => (
                <section key={g.id}>
                  <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--color-neutral)' }}>{g.id}. {g.title}</h3>
                  <dl className="space-y-2">
                    {g.terms.map(([symbol, name, meaning, example]) => (
                      <div key={name} className="p-3 rounded-xl" style={{ backgroundColor: 'var(--color-paper-2)' }}>
                        <dt className="flex items-baseline justify-between gap-3">
                          <span className="font-bold font-mono" style={{ color: 'var(--color-accent)' }}>{symbol}</span>
                          <span className="text-sm font-semibold text-right" style={{ color: 'var(--color-ink)' }}>{name}</span>
                        </dt>
                        <dd className="text-sm mt-1" style={{ color: 'var(--color-ink-2)' }}>{meaning}</dd>
                        <dd className="text-sm mt-1 font-mono" style={{ color: 'var(--color-neutral)' }}>{example}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
              {groups.length === 0 && <p className="text-sm text-center py-8" style={{ color: 'var(--color-neutral)' }}>Nothing found for “{query}”.</p>}
              <section>
                <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--color-neutral)' }}>Keyboard</h3>
                <dl className="p-3 rounded-xl text-sm grid grid-cols-[auto_1fr] gap-x-4 gap-y-1" style={{ backgroundColor: 'var(--color-paper-2)', color: 'var(--color-ink-2)' }}>
                  {KEYS.map(([key, what]) => (
                    <div key={key} className="contents"><dt className="font-mono font-bold" style={{ color: 'var(--color-ink)' }}>{key}</dt><dd>{what}</dd></div>
                  ))}
                </dl>
              </section>
            </div>
      </div>
    </div>
  );
}
