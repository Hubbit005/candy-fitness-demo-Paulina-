// Prosta walidacja formularzy z komunikatami po polsku.
export type Rule = (v: string, el: HTMLInputElement | HTMLTextAreaElement) => string | null;

export const rules = {
  required: (msg = 'To pole jest wymagane.'): Rule => (v) => (v.trim() ? null : msg),
  name: (): Rule => (v) => (v.trim().length >= 2 ? null : 'Wpisz imię (min. 2 litery).'),
  phone: (): Rule => (v) => (/^\+?[\d\s-]{9,15}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 9 ? null : 'Wpisz numer telefonu, np. 600 100 200.'),
  email: (): Rule => (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : 'Wpisz poprawny adres e-mail.'),
};

export function setError(el: HTMLElement, msg: string | null): void {
  const errEl = el.id ? document.getElementById(`${el.id}-err`) : null;
  if (msg) {
    el.setAttribute('aria-invalid', 'true');
    if (errEl) { errEl.textContent = msg; el.setAttribute('aria-describedby', errEl.id); }
  } else {
    el.removeAttribute('aria-invalid');
    if (errEl) errEl.textContent = '';
  }
}

/** Waliduje pola; zwraca true, gdy wszystko OK. Ustawia fokus na pierwszym błędnym polu. */
export function validate(form: HTMLFormElement, map: Record<string, Rule[]>): boolean {
  let firstBad: HTMLElement | null = null;
  for (const [name, list] of Object.entries(map)) {
    const el = form.elements.namedItem(name) as HTMLInputElement | null;
    if (!el) continue;
    let msg: string | null = null;
    for (const r of list) { msg = r(el.value, el); if (msg) break; }
    setError(el, msg);
    if (msg && !firstBad) firstBad = el;
  }
  firstBad?.focus();
  return !firstBad;
}

/** Walidacja checkboxa zgody. */
export function checkConsent(form: HTMLFormElement, errEl: HTMLElement | null): boolean {
  const box = form.elements.namedItem('consent') as HTMLInputElement | null;
  const ok = !!box?.checked;
  if (errEl) errEl.textContent = ok ? '' : 'Zaznacz zgodę, żeby kontynuować.';
  if (!ok) box?.focus();
  return ok;
}

/** Czyści błędy po poprawieniu pola. */
export function liveClear(form: HTMLFormElement): void {
  form.addEventListener('input', (e) => {
    const t = e.target as HTMLElement;
    if (t.getAttribute('aria-invalid') === 'true') setError(t, null);
  });
}
