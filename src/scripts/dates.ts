export const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fromMin = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const atTime = (d: Date, t: string) => { const x = new Date(d); const [h, m] = t.split(':').map(Number); x.setHours(h, m, 0, 0); return x; };
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
/** Poniedziałek tygodnia, w którym jest data d. */
export const mondayOf = (d: Date) => { const x = startOfDay(d); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); };

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pl-PL', o);
export const fmtShort = (d: Date) => fmt({ day: 'numeric', month: 'numeric' }).format(d).replace(/\.$/, '');
export const fmtLong = (d: Date) => fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(d);
export const fmtDayMonth = (d: Date) => fmt({ day: 'numeric', month: 'long' }).format(d);
export const fmtWeekdayShort = (d: Date) => fmt({ weekday: 'short' }).format(d).replace('.', '');
