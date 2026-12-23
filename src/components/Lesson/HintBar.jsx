import { Fragment } from 'react';

// Bottom bar with short "how to interact" hints separated by dots.
export default function HintBar({ hints = [], children }) {
  return (
    <div
      className="px-4 py-1.5 text-xs hidden md:flex items-center justify-center gap-3 border-t flex-shrink-0"
      style={{ backgroundColor: 'var(--color-paper-2)', borderColor: 'var(--color-rule)', color: 'var(--color-neutral)' }}
    >
      {hints.map((h, i) => (
        <Fragment key={i}>
          {i > 0 && <span>·</span>}
          <span>{h}</span>
        </Fragment>
      ))}
      {children && hints.length > 0 && <span>·</span>}
      {children}
    </div>
  );
}
