// Grafik: daty, liczniki wolnych miejsc, zapis/odwołanie, lista rezerwowa, zakładki dni.
// Wszystko w przeglądarce: zajęte miejsca (losowo 3–9) w sessionStorage, rezerwacje w localStorage.
// PRODUKCJA: zamiast localStorage podpiąć API rezerwacji (np. Supabase/Firebase lub system typu
// WodGuru/Zenamu) – funkcje loadBookings/saveBookings i takenFor to jedyne miejsca do podmiany.
import { pageData } from './data';
import { readJSON, writeJSON, KEYS, type Person } from './store';
import { addDays, atTime, fmtDayMonth, fmtLong, fmtShort, isoDate, mondayOf } from './dates';
import { openModal, initModal, showStep } from './modal';
import { validate, rules, liveClear, checkConsent } from './validate';
import { downloadIcs } from './ics';

interface Booking {
  key: string; slotId: string; date: string; time: string; classId: string; className: string;
  instructor: string; duration: number; waitlist: boolean; name: string; phone: string; email: string; createdAt: string;
}
interface SlotCtx { el: HTMLElement; key: string; start: Date; slotId: string; time: string; classId: string; className: string; instructor: string; duration: number; }

const data = pageData();
const CAP = data.capacity;

const loadBookings = (): Booking[] => readJSON<Booking[]>(KEYS.bookings, []);
const saveBookings = (b: Booking[]) => writeJSON(KEYS.bookings, b);

function takenFor(key: string): number {
  const map = readJSON<Record<string, number>>(KEYS.taken, {}, 'session');
  if (typeof map[key] !== 'number') {
    const { randomTakenMin: lo, randomTakenMax: hi } = data;
    map[key] = lo + Math.floor(Math.random() * (hi - lo + 1));
    writeJSON(KEYS.taken, map, 'session');
  }
  return map[key];
}

export function initSchedule(): void {
  const root = document.querySelector<HTMLElement>('[data-schedule-root]');
  if (!root) return;
  const slotEls = Array.from(root.querySelectorAll<HTMLElement>('[data-slot]'));
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-day-tab]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-day-panel]'));
  const weekBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-week]'));
  const now = new Date();

  // Pierwszy tydzień z nadchodzącymi zajęciami (w niedzielę pokazujemy już kolejny).
  const thisMonday = mondayOf(now);
  const startOf = (monday: Date, el: HTMLElement) => atTime(addDays(monday, Number(el.dataset.weekday) - 1), el.dataset.time || '00:00');
  const hasUpcoming = slotEls.some((el) => startOf(thisMonday, el) > now);
  const baseMonday = hasUpcoming ? thisMonday : addDays(thisMonday, 7);
  if (!hasUpcoming && weekBtns[0]) weekBtns[0].textContent = 'Najbliższy tydzień';
  let weekOffset = 0;
  const weekMonday = () => addDays(baseMonday, weekOffset * 7);

  const ctxFor = (el: HTMLElement): SlotCtx => {
    const start = startOf(weekMonday(), el);
    const slotId = el.dataset.slot || '';
    return {
      el, start, slotId, key: `${isoDate(start)}_${slotId}`, time: el.dataset.time || '',
      classId: el.dataset.classId || '', className: el.dataset.className || '', instructor: el.dataset.instructor || '',
      duration: Number(el.dataset.duration) || 60,
    };
  };

  function stateFor(c: SlotCtx) {
    const mine = loadBookings().find((b) => b.key === c.key);
    const taken = Math.min(CAP, takenFor(c.key) + (mine && !mine.waitlist ? 1 : 0));
    const free = Math.max(0, CAP - taken);
    return { mine, taken, free, past: c.start <= new Date() };
  }

  function renderSlot(el: HTMLElement): void {
    const c = ctxFor(el);
    const s = stateFor(c);
    const status = el.querySelector<HTMLElement>('[data-status]')!;
    const bar = el.querySelector<HTMLElement>('[data-bar]')!;
    const btn = el.querySelector<HTMLButtonElement>('[data-book]')!;
    const cancel = el.querySelector<HTMLButtonElement>('[data-cancel]')!;
    const label = `${c.className}, ${fmtLong(c.start)}, ${c.time}`;

    el.classList.remove('is-low', 'is-full', 'is-mine', 'is-past');
    bar.style.width = `${(s.taken / CAP) * 100}%`;
    btn.disabled = false;
    cancel.hidden = true;

    if (s.past) {
      el.classList.add('is-past');
      status.textContent = 'Zajęcia już się odbyły';
      btn.textContent = 'Zakończone';
      btn.disabled = true;
    } else if (s.mine) {
      el.classList.add('is-mine');
      status.textContent = s.mine.waitlist ? 'Jesteś na liście rezerwowej' : `Masz miejsce · wolne: ${s.free}\u00a0z\u00a0${CAP}`;
      btn.textContent = s.mine.waitlist ? 'Na liście rezerwowej' : 'Masz rezerwację ✓';
      btn.disabled = true;
      cancel.hidden = false;
      cancel.setAttribute('aria-label', `Odwołaj rezerwację: ${label}`);
    } else if (s.free === 0) {
      el.classList.add('is-full');
      status.textContent = 'Lista rezerwowa';
      btn.textContent = 'Dopisz się';
      btn.setAttribute('aria-label', `Dopisz się do listy rezerwowej: ${label}`);
    } else {
      if (s.free <= 2) el.classList.add('is-low');
      status.textContent = `Wolne miejsca: ${s.free}\u00a0z\u00a0${CAP}`;
      btn.textContent = 'Zapisz się';
      btn.setAttribute('aria-label', `Zapisz się: ${label}`);
    }
  }

  function renderDates(): void {
    const monday = weekMonday();
    tabs.forEach((t) => {
      const panel = panels.find((p) => p.dataset.dayPanel === t.dataset.dayTab);
      const wd = Number(panel?.querySelector<HTMLElement>('[data-slot]')?.dataset.weekday || 1);
      const d = addDays(monday, wd - 1);
      document.querySelectorAll<HTMLElement>(`[data-day-date="${t.dataset.dayTab}"]`).forEach((n) => {
        n.textContent = n.closest('.day-tab') ? fmtShort(d) : fmtDayMonth(d);
      });
    });
  }

  function renderAll(): void {
    try {
      renderDates();
      slotEls.forEach(renderSlot);
    } catch (err) {
      console.error('Błąd renderowania grafiku', err);
    }
  }

  // --- Zakładki dni (mobile) ---
  function selectTab(tab: HTMLButtonElement, focus = false): void {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => p.classList.toggle('is-active', p.id === tab.getAttribute('aria-controls')));
    if (focus) tab.focus();
    // przewiń tylko pasek zakładek w poziomie (bez przewijania strony)
    const bar = tab.parentElement;
    if (bar && bar.scrollWidth > bar.clientWidth) {
      bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: focus ? 'smooth' : 'auto' });
    }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      const map: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      selectTab(tabs[(map[e.key] + tabs.length) % tabs.length], true);
    });
  });
  function defaultTab(): HTMLButtonElement {
    if (weekOffset === 0 && baseMonday.getTime() === thisMonday.getTime()) {
      const wd = now.getDay(); // 1..6 = pn..sb
      const idx = slotEls.findIndex((el) => Number(el.dataset.weekday) === wd && startOf(thisMonday, el) > now);
      const el = idx >= 0 ? slotEls[idx] : slotEls.find((x) => startOf(thisMonday, x) > now);
      const key = el?.closest<HTMLElement>('[data-day-panel]')?.dataset.dayPanel;
      const t = tabs.find((x) => x.dataset.dayTab === key);
      if (t) return t;
    }
    return tabs[0];
  }

  // --- Przełącznik tygodnia ---
  weekBtns.forEach((b) => b.addEventListener('click', () => {
    weekOffset = Number(b.dataset.week) || 0;
    weekBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderAll();
    if (tabs.length) selectTab(defaultTab());
  }));

  // --- Modal zapisu ---
  const dlg = document.getElementById('booking-modal') as HTMLDialogElement | null;
  const form = dlg?.querySelector<HTMLFormElement>('[data-booking-form]');
  let current: SlotCtx | null = null;
  let lastBooking: Booking | null = null;

  if (dlg && form) {
    initModal(dlg);
    liveClear(form);
    const alertEl = dlg.querySelector<HTMLElement>('[data-form-alert]')!;
    const consentErr = dlg.querySelector<HTMLElement>('[data-consent-err]');
    const submitBtn = dlg.querySelector<HTMLButtonElement>('[data-submit]')!;

    const summaryHtml = (c: SlotCtx, waitlist: boolean) => `
      <strong>${c.className}</strong>
      <span>${cap(fmtLong(c.start))}, godz. ${c.time}</span>
      <span>Prowadzi: ${c.instructor} · Studio, ul. Szarych Szeregów 1b/3</span>
      ${waitlist ? '<span><b>Brak wolnych miejsc</b> – zapiszesz się na listę rezerwową. Damy znać, gdy zwolni się miejsce.</span>' : ''}`;

    root.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const slotEl = target.closest<HTMLElement>('[data-slot]');
      if (!slotEl) return;
      if (target.closest('[data-cancel]')) {
        const c = ctxFor(slotEl);
        if (!window.confirm(`Odwołać rezerwację: ${c.className}, ${fmtLong(c.start)} ${c.time}?`)) return;
        saveBookings(loadBookings().filter((b) => b.key !== c.key));
        renderSlot(slotEl);
        slotEl.querySelector<HTMLButtonElement>('[data-book]')?.focus();
        return;
      }
      if (!target.closest('[data-book]')) return;
      current = ctxFor(slotEl);
      const s = stateFor(current);
      if (s.past || s.mine) return;
      const waitlist = s.free === 0;
      dlg.querySelector<HTMLElement>('[data-title]')!.textContent = waitlist ? 'Lista rezerwowa' : 'Zapis na zajęcia';
      dlg.querySelector<HTMLElement>('[data-summary]')!.innerHTML = summaryHtml(current, waitlist);
      submitBtn.textContent = waitlist ? 'Dopisuję się do listy' : 'Rezerwuję miejsce';
      alertEl.textContent = '';
      // podpowiedź danych z poprzedniego zapisu (tylko w tej przeglądarce)
      const p = readJSON<Person | null>(KEYS.person, null);
      (['name', 'phone', 'email'] as const).forEach((k) => {
        const inp = form.elements.namedItem(k) as HTMLInputElement;
        if (p && !inp.value) inp.value = p[k] || '';
      });
      showStep(dlg, 'form');
      openModal(dlg, p ? '[data-submit]' : '#bk-name');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!current) return;
      const ok = validate(form, { name: [rules.name()], phone: [rules.phone()], email: [rules.email()] });
      if (!ok || !checkConsent(form, consentErr)) return;
      try {
        const fd = new FormData(form);
        const person: Person = { name: String(fd.get('name')).trim(), phone: String(fd.get('phone')).trim(), email: String(fd.get('email')).trim() };
        const s = stateFor(current);
        if (s.mine) throw new Error('Masz już rezerwację na te zajęcia.');
        if (s.past) throw new Error('Te zajęcia już się rozpoczęły.');
        const booking: Booking = {
          key: current.key, slotId: current.slotId, date: isoDate(current.start), time: current.time, classId: current.classId,
          className: current.className, instructor: current.instructor, duration: current.duration, waitlist: s.free === 0,
          ...person, createdAt: new Date().toISOString(),
        };
        saveBookings([...loadBookings(), booking]);
        writeJSON(KEYS.person, person);
        lastBooking = booking;
        renderSlot(current.el);
        const after = stateFor(current);
        dlg.querySelector<HTMLElement>('[data-done-title]')!.textContent = booking.waitlist ? 'Jesteś na liście rezerwowej' : 'Do zobaczenia na zajęciach! 💗';
        dlg.querySelector<HTMLElement>('[data-done-text]')!.textContent = booking.waitlist
          ? `${person.name}, gdy zwolni się miejsce, dostaniesz wiadomość.`
          : `${person.name}, Twoje miejsce czeka. Zostało jeszcze ${after.free}\u00a0z\u00a0${CAP} miejsc.`;
        dlg.querySelector<HTMLElement>('[data-done-summary]')!.innerHTML = summaryHtml(current, false);
        (dlg.querySelector('[data-ics]') as HTMLElement).hidden = booking.waitlist;
        showStep(dlg, 'done');
        requestAnimationFrame(() => dlg.querySelector<HTMLElement>(booking.waitlist ? '[data-step="done"] [data-modal-close]' : '[data-ics]')?.focus());
      } catch (err) {
        alertEl.textContent = err instanceof Error ? err.message : 'Coś poszło nie tak. Spróbuj ponownie.';
      }
    });

    dlg.querySelector('[data-ics]')?.addEventListener('click', () => {
      if (!current || !lastBooking) return;
      downloadIcs({
        uid: `${lastBooking.key}-${Date.now()}`,
        title: `${current.className} – Candy Fitness`,
        start: current.start,
        durationMin: current.duration,
        location: `${data.site.street}, ${data.site.city}`,
        description: `Prowadzi: ${current.instructor}. Przyjdź 10 minut wcześniej. Tel. ${data.site.phone}`,
      }, `candy-${lastBooking.slotId}-${lastBooking.date}.ics`);
    });
  }

  renderAll();
  if (tabs.length) selectTab(defaultTab());
  // Odświeżaj stany co minutę (np. zajęcia, które właśnie się zaczęły).
  window.setInterval(() => slotEls.forEach(renderSlot), 60000);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
