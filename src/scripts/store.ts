// Bezpieczny dostęp do localStorage / sessionStorage (tryb prywatny, blokady itp.).
type Area = 'local' | 'session';
const area = (a: Area): Storage | null => {
  try {
    return a === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
};
const memory = new Map<string, string>();

export function readJSON<T>(key: string, fallback: T, a: Area = 'local'): T {
  try {
    const raw = area(a)?.getItem(key) ?? memory.get(`${a}:${key}`) ?? null;
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown, a: Area = 'local'): boolean {
  const raw = JSON.stringify(value);
  try {
    const s = area(a);
    if (!s) throw new Error('no storage');
    s.setItem(key, raw);
    return true;
  } catch {
    memory.set(`${a}:${key}`, raw); // awaryjnie: pamięć do końca wizyty
    return false;
  }
}

export const KEYS = {
  bookings: 'candy.bookings.v1',
  taken: 'candy.taken.v1',
  person: 'candy.person.v1',
  purchases: 'candy.purchases.v1',
  ptBookings: 'candy.pt.v1',
  applications: 'candy.join.v1',
};

export interface Person { name: string; phone: string; email: string; }
