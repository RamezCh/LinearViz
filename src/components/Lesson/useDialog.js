import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not([disabled]), input, a[href], [tabindex="0"]';

/*
 * Keyboard behaviour for anything that covers the page: focus moves in when
 * it opens, Tab stays inside, Escape closes, and focus goes back afterwards.
 * Put the returned ref on the element with role="dialog" and tabIndex={-1}.
 */
export function useDialog(open, onClose) {
  const ref = useRef(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { close.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === ref.current)) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); before?.focus?.(); };
  }, [open]);

  return ref;
}
