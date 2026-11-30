// Obsługa modali opartych na <dialog>: focus trap, Esc, klik w tło, powrót fokusu.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const returnTo = new WeakMap<HTMLDialogElement, HTMLElement | null>();

function visibleFocusable(dlg: HTMLDialogElement): HTMLElement[] {
  return Array.from(dlg.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
}

export function openModal(dlg: HTMLDialogElement, focusSelector?: string): void {
  returnTo.set(dlg, document.activeElement as HTMLElement | null);
  try {
    if (!dlg.open) dlg.showModal();
  } catch {
    dlg.setAttribute('open', '');
  }
  document.body.classList.add('modal-open');
  const target = (focusSelector && dlg.querySelector<HTMLElement>(focusSelector)) || visibleFocusable(dlg)[0];
  requestAnimationFrame(() => target?.focus());
}

export function closeModal(dlg: HTMLDialogElement): void {
  if (dlg.open) dlg.close();
}

export function initModal(dlg: HTMLDialogElement, onClose?: () => void): void {
  dlg.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
    const el = returnTo.get(dlg);
    if (el && document.contains(el)) el.focus();
    onClose?.();
  });
  // klik w tło (poza treścią)
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) closeModal(dlg);
  });
  dlg.querySelectorAll<HTMLElement>('[data-modal-close]').forEach((b) => b.addEventListener('click', () => {
    // link prowadzący do innej sekcji: nie wracamy fokusem do przycisku, który otworzył modal
    if (b.hasAttribute('data-no-return')) returnTo.set(dlg, null);
    closeModal(dlg);
  }));
  // focus trap (Tab / Shift+Tab nie opuszcza modala)
  dlg.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = visibleFocusable(dlg);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

/** Przełącza kroki w modalu: [data-step="form"] / [data-step="done"]. */
export function showStep(root: HTMLElement, step: string): void {
  root.querySelectorAll<HTMLElement>('[data-step]').forEach((s) => (s.hidden = s.dataset.step !== step));
}
