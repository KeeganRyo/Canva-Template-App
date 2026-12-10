import type { Listing } from './types';

/**
 * Daftar apartemen yang pernah dipakai, untuk saran di kolom Nama.
 * Disimpan di browser (localStorage) di HP/komputer yang sama.
 */
export interface Building {
  nama: string;
  lokasi: string;
  label: string; // label kustom di atas judul ('' = otomatis)
  used: number; // terakhir dipakai (timestamp)
  n: number; // berapa kali dipakai
}

const KEY = 'ls.gedung';

export const keyOf = (nama: string) => nama.toLowerCase().replace(/[^a-z0-9]/g, '');

export function loadBuildings(): Building[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as Building[]) : [];
    return Array.isArray(list) ? list.filter((b) => b && typeof b.nama === 'string' && b.nama.trim()) : [];
  } catch {
    return [];
  }
}

export function saveBuildings(list: Building[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* penyimpanan tidak tersedia */
  }
}

/** Simpan / perbarui apartemen dari listing saat ini (dipanggil saat export, share, salin caption). */
export function rememberBuilding(list: Building[], L: Listing): Building[] {
  const nama = L.nama.trim();
  if (!nama) return list;
  const k = keyOf(nama);
  const old = list.find((b) => keyOf(b.nama) === k);
  const next: Building = {
    nama,
    lokasi: L.lokasi.trim() || old?.lokasi || '',
    label: L.label.trim() || old?.label || '',
    used: Date.now(),
    n: (old?.n ?? 0) + 1,
  };
  return [next, ...list.filter((b) => keyOf(b.nama) !== k)].slice(0, 300);
}

export function forgetBuilding(list: Building[], nama: string): Building[] {
  const k = keyOf(nama);
  return list.filter((b) => keyOf(b.nama) !== k);
}

/** Saran untuk teks yang sedang diketik (cocok di awal kata diutamakan). */
export function suggestBuildings(list: Building[], query: string, max = 6): Building[] {
  const q = keyOf(query);
  const sorted = [...list].sort((a, b) => b.used - a.used);
  if (!q) return sorted.slice(0, max);
  const words = (b: Building) => b.nama.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const starts = sorted.filter((b) => keyOf(b.nama).startsWith(q) || words(b).some((w) => w.startsWith(q)));
  const contains = sorted.filter((b) => !starts.includes(b) && keyOf(b.nama).includes(q));
  return [...starts, ...contains].filter((b) => keyOf(b.nama) !== q || b.lokasi).slice(0, max);
}

export function findBuilding(list: Building[], nama: string): Building | undefined {
  const k = keyOf(nama);
  return k ? list.find((b) => keyOf(b.nama) === k) : undefined;
}
