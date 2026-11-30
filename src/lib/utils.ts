import fs from 'node:fs';
import path from 'node:path';

/** Buduje ścieżkę z uwzględnieniem `base` (GitHub Pages). */
export function url(p = ''): string {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return base + p.replace(/^\//, '');
}

/** Sprawdza w czasie budowania, czy plik istnieje w public/. */
export function publicFileExists(p: string): boolean {
  try {
    return fs.existsSync(path.join(process.cwd(), 'public', p));
  } catch {
    return false;
  }
}

export const formatPrice = (n: number) => `${n.toLocaleString('pl-PL').replace(/ /g, ' ')} zł`;
