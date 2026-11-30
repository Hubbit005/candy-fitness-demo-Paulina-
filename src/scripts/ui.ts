// Nawigacja, szuflada menu, animacje pojawiania się, formularz rekrutacyjny.
import { openModal, initModal, closeModal } from './modal';
import { validate, rules, liveClear, checkConsent } from './validate';
import { readJSON, writeJSON, KEYS } from './store';

export function initNav(): void {
  const nav = document.querySelector<HTMLElement>('.nav');
  const onScroll = () => nav?.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const drawer = document.getElementById('drawer') as HTMLDialogElement | null;
  const burger = document.querySelector<HTMLButtonElement>('[data-drawer-open]');
  if (!drawer || !burger) return;
  initModal(drawer, () => burger.setAttribute('aria-expanded', 'false'));
  burger.addEventListener('click', () => {
    burger.setAttribute('aria-expanded', 'true');
    openModal(drawer);
  });
  drawer.querySelector('[data-drawer-close]')?.addEventListener('click', () => closeModal(drawer));
  drawer.querySelectorAll<HTMLAnchorElement>('[data-drawer-link]').forEach((a) =>
    a.addEventListener('click', (e) => {
      // zamknij szufladę, potem przewiń do sekcji (bez powrotu fokusu na hamburger)
      e.preventDefault();
      const hash = a.hash;
      drawer.addEventListener('close', () => {
        const target = hash ? document.querySelector<HTMLElement>(hash) : null;
        if (target) {
          target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          history.replaceState(null, '', hash);
        }
      }, { once: true });
      closeModal(drawer);
    })
  );
}

export function initReveal(): void {
  const els = document.querySelectorAll<HTMLElement>('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-visible')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((el) => io.observe(el));
}

export function initJoin(): void {
  const form = document.querySelector<HTMLFormElement>('[data-join-form]');
  if (!form) return;
  liveClear(form);
  const done = document.querySelector<HTMLElement>('[data-join-done]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = validate(form, {
      name: [rules.name()], phone: [rules.phone()], email: [rules.email()],
      classes: [rules.required('Napisz, jakie zajęcia chcesz prowadzić.')],
      availability: [rules.required('Podaj dni i godziny, w których możesz prowadzić zajęcia.')],
    });
    if (!ok || !checkConsent(form, form.querySelector('[data-join-consent-err]'))) return;
    try {
      const fd = Object.fromEntries(new FormData(form).entries());
      const list = readJSON<unknown[]>(KEYS.applications, []);
      list.push({ ...fd, at: new Date().toISOString() });
      writeJSON(KEYS.applications, list);
      const name = String(fd.name || '').trim();
      form.hidden = true;
      if (done) {
        done.hidden = false;
        const t = done.querySelector<HTMLElement>('[data-join-name]');
        if (t) t.textContent = name;
        done.focus();
      }
    } catch {
      const a = form.querySelector<HTMLElement>('[data-join-alert]');
      if (a) a.textContent = 'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.';
    }
  });
  document.querySelector('[data-join-again]')?.addEventListener('click', () => {
    form.reset();
    form.hidden = false;
    if (done) done.hidden = true;
    (form.elements.namedItem('name') as HTMLElement)?.focus();
  });
}
