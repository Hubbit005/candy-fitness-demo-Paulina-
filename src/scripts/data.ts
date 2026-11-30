// Dane z plików JSON przekazane do przeglądarki przez <script type="application/json" id="candy-data">.
export interface ClassInfo { id: string; name: string; intensity: number; durationMin: number; description: string; }
export interface PassProduct { id: string; name: string; price: number; unit: string; }
export interface PageData {
  capacity: number;
  randomTakenMin: number;
  randomTakenMax: number;
  lastClassByWeekday: Record<string, string>;
  personal: {
    sessionMin: number;
    slotStepMin: number;
    daysAhead: number;
    availability: Record<string, [string, string][]>;
  };
  products: Record<string, PassProduct & { kind: 'pass' | 'pt' }>;
  site: { name: string; street: string; city: string; phone: string };
}

let cache: PageData | null = null;
export function pageData(): PageData {
  if (cache) return cache;
  const el = document.getElementById('candy-data');
  cache = JSON.parse(el?.textContent || '{}') as PageData;
  return cache;
}
