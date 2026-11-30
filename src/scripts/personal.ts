// Widżet rezerwacji treningu personalnego w stylu Cal.com (dzień → godzina → dane → potwierdzenie).
// CAL.COM: w produkcji cały blok [data-pt-booker] można zastąpić oficjalnym embedem:
//   <div id="cal-inline"></div>
//   <script> (function (C, A, L) { ... })(window, "https://app.cal.com/embed/embed.js", "init");
//     Cal("init", { origin: "https://cal.com" });
//     Cal("inline", { elementOrSelector: "#cal-inline", calLink: "paulina-szymko/trening-personalny" });
//   </script>
// Dostępność (godziny) ustawia się wtedy w panelu Cal.com zamiast w src/data/pricing.json.
import { pageData } from './data';
import { readJSON, writeJSON, KEYS, type Person } from './store';
import { addDays, atTime, fmtDayMonth, fmtLong, fromMin, isoDate, mondayOf, startOfDay, toMin } from './dates';
import { validate, rules, liveClear, checkConsent } from './validate';
import { downloadIcs } from './ics';

interface PtBooking { date: string; time: string; type: string; goal: string; name: string; phone: string; email: string; createdAt: string; }

const WEEK = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Deterministyczne "zajęte" terminy, żeby kalendarz wyglądał realnie (część slotów zajęta).
function pseudoTaken(key: string): boolean {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 10 < 3;
}

export function initPersonal(): void {
  const root = document.querySelector<HTMLElement>('[data-pt-booker]');
  if (!root) return;
  const { personal, site } = pageData();
  const grid = root.querySelector<HTMLElement>('[data-pt-days]')!;
  const slotsBox = root.querySelector<HTMLElement>('[data-pt-slots]')!;
  const slotsTitle = root.querySelector<HTMLElement>('[data-pt-slots-title]')!;
  const form = root.querySelector<HTMLFormElement>('[data-pt-form]')!;
  const summary = root.querySelectorAll<HTMLElement>('[data-pt-summary]');
  const consentErr = root.querySelector<HTMLElement>('[data-pt-consent-err]');
  const alertEl = root.querySelector<HTMLElement>('[data-pt-alert]')!;
  liveClear(form);

  const today = startOfDay(new Date());
  const last = addDays(today, personal.daysAhead - 1);
  let selDay: Date | null = null;
  let selTime = '';

  const load = () => readJSON<PtBooking[]>(KEYS.ptBookings, []);
  const step = (name: string) => {
    root.querySelectorAll<HTMLElement>('[data-pt-step]').forEach((s) => (s.hidden = s.dataset.ptStep !== name));
    root.dataset.step = name;
  };

  function slotsFor(d: Date): string[] {
    const wd = d.getDay(); // 0 = niedziela
    const windows = personal.availability[String(wd)] || [];
    const booked = new Set(load().filter((b) => b.date === isoDate(d)).map((b) => b.time));
    const now = new Date();
    const out: string[] = [];
    for (const [from, to] of windows) {
      for (let m = toMin(from); m + personal.sessionMin <= toMin(to); m += personal.slotStepMin) {
        const t = fromMin(m);
        if (atTime(d, t) <= now) continue;
        if (booked.has(t) || pseudoTaken(`${isoDate(d)}-${t}`)) continue;
        out.push(t);
      }
    }
    return out;
  }

  function renderDays(): void {
    const start = mondayOf(today);
    const end = addDays(mondayOf(last), 6);
    const cells: string[] = WEEK.map((w) => `<span class="cal__wd" aria-hidden="true">${w}</span>`);
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const inRange = d >= today && d <= last;
      const free = inRange ? slotsFor(d).length : 0;
      const sel = selDay && isoDate(d) === isoDate(selDay);
      const label = `${cap(fmtLong(d))}${inRange ? (free ? `, wolne terminy: ${free}` : ', brak wolnych terminów') : ''}`;
      cells.push(`<button type="button" class="cal__day${sel ? ' is-sel' : ''}${free ? ' has-free' : ''}${isoDate(d) === isoDate(today) ? ' is-today' : ''}"
        data-date="${isoDate(d)}" ${!inRange || !free ? 'disabled' : ''} aria-pressed="${sel ? 'true' : 'false'}" aria-label="${label}">
        <span>${d.getDate()}</span></button>`);
    }
    grid.innerHTML = cells.join('');
    root.querySelector<HTMLElement>('[data-pt-range]')!.textContent = `${fmtDayMonth(today)} – ${fmtDayMonth(last)}`;
  }

  function renderSlots(): void {
    if (!selDay) {
      slotsTitle.textContent = 'Wybierz dzień';
      slotsBox.innerHTML = '<p class="cal__empty">Najpierw kliknij dzień w kalendarzu. Kropka oznacza wolne terminy.</p>';
      return;
    }
    slotsTitle.textContent = cap(fmtLong(selDay));
    const list = slotsFor(selDay);
    slotsBox.innerHTML = list.length
      ? list.map((t) => `<button type="button" class="cal__slot" data-time="${t}">${t}</button>`).join('')
      : '<p class="cal__empty">Brak wolnych terminów tego dnia.</p>';
  }

  grid.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-date]');
    if (!b || b.disabled) return;
    const [y, m, d] = (b.dataset.date || '').split('-').map(Number);
    selDay = new Date(y, m - 1, d);
    renderDays();
    renderSlots();
    grid.querySelector<HTMLElement>(`[data-date="${b.dataset.date}"]`)?.focus();
    if (window.matchMedia('(max-width: 819px)').matches) slotsTitle.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  slotsBox.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-time]');
    if (!b || !selDay) return;
    selTime = b.dataset.time || '';
    const end = fromMin(toMin(selTime) + personal.sessionMin);
    summary.forEach((s) => (s.innerHTML = `<strong>Trening personalny</strong><span>${cap(fmtLong(selDay!))}, ${selTime}–${end}</span><span>Studio, ${site.street}</span>`));
    const p = readJSON<Person | null>(KEYS.person, null);
    (['name', 'phone', 'email'] as const).forEach((k) => {
      const inp = form.elements.namedItem(k) as HTMLInputElement;
      if (p && !inp.value) inp.value = p[k] || '';
    });
    alertEl.textContent = '';
    step('form');
    root.querySelector<HTMLElement>('#pt-name')?.focus({ preventScroll: false });
  });

  root.querySelector('[data-pt-back]')?.addEventListener('click', () => {
    step('pick');
    slotsBox.querySelector<HTMLElement>(`[data-time="${selTime}"]`)?.focus();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!selDay || !selTime) return;
    if (!validate(form, { name: [rules.name()], phone: [rules.phone()], email: [rules.email()] })) return;
    if (!checkConsent(form, consentErr)) return;
    try {
      if (!slotsFor(selDay).includes(selTime)) throw new Error('Ten termin właśnie się zajął. Wybierz inny.');
      const fd = new FormData(form);
      const person: Person = { name: String(fd.get('name')).trim(), phone: String(fd.get('phone')).trim(), email: String(fd.get('email')).trim() };
      const b: PtBooking = { date: isoDate(selDay), time: selTime, type: String(fd.get('type')), goal: String(fd.get('goal') || ''), ...person, createdAt: new Date().toISOString() };
      writeJSON(KEYS.ptBookings, [...load(), b]);
      writeJSON(KEYS.person, person);
      root.querySelector<HTMLElement>('[data-pt-done-text]')!.textContent = `${person.name}, termin jest Twój. Szczegóły i cel treningu ustalimy przed spotkaniem.`;
      step('done');
      root.querySelector<HTMLElement>('[data-pt-ics]')?.focus();
      renderDays();
    } catch (err) {
      alertEl.textContent = err instanceof Error ? err.message : 'Coś poszło nie tak. Spróbuj ponownie.';
    }
  });

  root.querySelector('[data-pt-ics]')?.addEventListener('click', () => {
    if (!selDay) return;
    downloadIcs({
      uid: `pt-${isoDate(selDay)}-${selTime}-${Date.now()}`,
      title: 'Trening personalny – Candy Fitness',
      start: atTime(selDay, selTime),
      durationMin: personal.sessionMin,
      location: `${site.street}, ${site.city}`,
      description: `Trening personalny z Pauliną. Tel. ${site.phone}`,
    }, `candy-trening-${isoDate(selDay)}.ics`);
  });

  root.querySelector('[data-pt-again]')?.addEventListener('click', () => {
    selTime = '';
    selDay = null;
    renderDays();
    renderSlots();
    step('pick');
    grid.querySelector<HTMLElement>('.cal__day:not([disabled])')?.focus();
  });

  renderDays();
  renderSlots();
  step('pick');
}
