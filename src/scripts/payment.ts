// Płatność demo: BLIK / karta / Przelewy24. Nic nie jest wysyłane ani pobierane.
// STRIPE: w produkcji funkcja handlePay() wywołuje endpoint tworzący Stripe Checkout Session
// (payment_method_types: ['blik', 'card', 'p24'], currency: 'pln') i przekierowuje na session.url.
import { pageData } from './data';
import { openModal, initModal, showStep } from './modal';
import { validate, rules, liveClear } from './validate';
import { readJSON, writeJSON, KEYS } from './store';

const price = (n: number) => `${n.toLocaleString('pl-PL').replace(/ /g, ' ')} zł`;
const NOTES: Record<string, string> = {
  card: 'Po kliknięciu „Zapłać” otworzy się bezpieczna strona płatności (w produkcji: Stripe). W demo od razu zobaczysz potwierdzenie.',
  p24: 'Po kliknięciu „Zapłać” wybierzesz swój bank w Przelewy24. W demo od razu zobaczysz potwierdzenie.',
};

export function initPayment(): void {
  const dlg = document.getElementById('payment-modal') as HTMLDialogElement | null;
  const form = dlg?.querySelector<HTMLFormElement>('[data-pay-form]');
  if (!dlg || !form) return;
  const { products } = pageData();
  initModal(dlg);
  liveClear(form);

  const summary = dlg.querySelector<HTMLElement>('[data-pay-summary]')!;
  const submit = dlg.querySelector<HTMLButtonElement>('[data-pay-submit]')!;
  const blikField = dlg.querySelector<HTMLElement>('[data-blik-field]')!;
  const note = dlg.querySelector<HTMLElement>('[data-method-note]')!;
  const alertEl = dlg.querySelector<HTMLElement>('[data-pay-alert]')!;
  const blikInput = form.elements.namedItem('blik') as HTMLInputElement;
  let productId = '';

  const method = () => (form.elements.namedItem('method') as RadioNodeList).value;
  const syncMethod = () => {
    const m = method();
    blikField.hidden = m !== 'blik';
    note.hidden = m === 'blik';
    note.textContent = NOTES[m] || '';
  };
  form.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).name === 'method') syncMethod(); });

  // formatowanie kodu BLIK: 123 456
  blikInput.addEventListener('input', () => {
    const d = blikInput.value.replace(/\D/g, '').slice(0, 6);
    blikInput.value = d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3)}` : d;
  });

  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-buy]');
    if (!btn) return;
    const p = products[btn.dataset.buy || ''];
    if (!p) return;
    productId = p.id;
    summary.innerHTML = `
      <span>${p.kind === 'pt' ? 'Trening personalny' : 'Karnet'}</span>
      <div class="row"><strong>${p.name}</strong><strong>${price(p.price)}</strong></div>
      <span>${p.unit}</span>`;
    submit.innerHTML = `Zapłać ${price(p.price)}`;
    submit.disabled = false;
    alertEl.textContent = '';
    const last = readJSON<{ email?: string } | null>(KEYS.person, null);
    const email = form.elements.namedItem('email') as HTMLInputElement;
    if (last?.email && !email.value) email.value = last.email;
    syncMethod();
    showStep(dlg, 'form');
    openModal(dlg);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const map = method() === 'blik'
      ? { blik: [(v: string) => (v.replace(/\D/g, '').length === 6 ? null : 'Wpisz 6 cyfr kodu BLIK.')], email: [rules.email()] }
      : { email: [rules.email()] };
    if (!validate(form, map)) return;
    handlePay();
  });

  function handlePay(): void {
    const p = products[productId];
    if (!p) return;
    submit.disabled = true;
    submit.innerHTML = '<span class="spinner" aria-hidden="true"></span> Przetwarzanie…';
    // DEMO: symulacja autoryzacji. Tu w produkcji: przekierowanie do Stripe Checkout.
    window.setTimeout(() => {
      try {
        const email = String(new FormData(form).get('email')).trim();
        const list = readJSON<unknown[]>(KEYS.purchases, []);
        list.push({ productId: p.id, name: p.name, price: p.price, method: method(), email, at: new Date().toISOString() });
        writeJSON(KEYS.purchases, list);
        dlg!.querySelector<HTMLElement>('[data-pay-done-text]')!.textContent =
          p.kind === 'pt'
            ? 'Pakiet jest aktywny. Wybierz termin w kalendarzu treningów personalnych.'
            : 'Karnet jest aktywny. Możesz od razu zapisać się na zajęcia z grafiku.';
        dlg!.querySelector<HTMLElement>('[data-pay-done-summary]')!.innerHTML = `
          <div class="row"><strong>${p.name}</strong><strong>${price(p.price)}</strong></div>
          <span>Metoda: ${({ blik: 'BLIK', card: 'Karta', p24: 'Przelewy24' } as Record<string, string>)[method()]}</span>
          <span>Potwierdzenie: ${email.replace(/</g, '&lt;')}</span>`;
        const go = dlg!.querySelector<HTMLAnchorElement>('[data-go-schedule]')!;
        go.textContent = p.kind === 'pt' ? 'Wybierz termin treningu' : 'Przejdź do grafiku';
        go.setAttribute('href', `${go.href.split('#')[0]}${p.kind === 'pt' ? '#rezerwacja-pt' : '#grafik'}`);
        blikInput.value = '';
        showStep(dlg!, 'done');
        requestAnimationFrame(() => go.focus());
      } catch {
        alertEl.textContent = 'Nie udało się zakończyć płatności. Spróbuj ponownie.';
        submit.disabled = false;
        submit.textContent = 'Zapłać';
      }
    }, 1300);
  }
}
