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
const SEED_KEY = 'ls.gedung.seed';
const SEED_VERSION = '1';

/** Apartemen yang sudah pernah diposting @live_property (daftar awal dropdown). */
const SEED: [string, string][] = [
  ['1Park Avenue', 'Kebayoran Lama - Jakarta Selatan'],
  ['Airlangga', 'Setiabudi - Jakarta Selatan'],
  ['Anandamaya Residence', 'Tanah Abang - Jakarta Pusat'],
  ['Botanica', 'Kebayoran Lama - Jakarta Selatan'],
  ['La Maison Barito', 'Kebayoran Baru - Jakarta Selatan'],
  ['Regent Residence', 'Karet Semanggi - Jakarta Selatan'],
  ['Senayan City Residence', 'Jl. Asia Afrika - Jakarta Pusat'],
  ['Senopati Suites', 'Senayan - Jakarta Selatan'],
  ['South Hills', 'Setiabudi - Jakarta Selatan'],
  ['SQ Residence', 'Cilandak - Jakarta Selatan'],
  ['The Pakubuwono Signature', 'Kebayoran Baru - Jakarta Selatan'],
  ['The Pakubuwono Spring', 'Kebayoran Lama - Jakarta Selatan'],
  ['The Pakubuwono View', 'Kebayoran Lama - Jakarta Selatan'],
  ['The Peak Sudirman', 'Setiabudi - Jakarta Selatan'],
];

export const keyOf = (nama: string) => nama.toLowerCase().replace(/[^a-z0-9]/g, '');

export function loadBuildings(): Building[] {
  let list: Building[] = [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Building[]) : [];
    list = Array.isArray(parsed) ? parsed.filter((b) => b && typeof b.nama === 'string' && b.nama.trim()) : [];
  } catch {
    list = [];
  }
  // Daftar awal ditambahkan sekali saja (apartemen yang dihapus pengguna tidak muncul lagi)
  let seeded = false;
  try {
    seeded = localStorage.getItem(SEED_KEY) === SEED_VERSION;
  } catch {
    /* abaikan */
  }
  if (!seeded) {
    const have = new Set(list.map((b) => keyOf(b.nama)));
    for (const [nama, lokasi] of SEED) {
      if (!have.has(keyOf(nama))) list.push({ nama, lokasi, label: '', used: 0, n: 0 });
    }
    try {
      localStorage.setItem(SEED_KEY, SEED_VERSION);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* abaikan */
    }
  }
  return list;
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
export function suggestBuildings(list: Building[], query: string, max = 8): Building[] {
  const q = keyOf(query);
  // Terakhir dipakai di atas; sisanya urut abjad
  const sorted = [...list].sort((a, b) => b.used - a.used || a.nama.localeCompare(b.nama));
  if (!q) return sorted.slice(0, 100); // kolom kosong: tampilkan semua
  const words = (b: Building) => b.nama.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const starts = sorted.filter((b) => keyOf(b.nama).startsWith(q) || words(b).some((w) => w.startsWith(q)));
  const contains = sorted.filter((b) => !starts.includes(b) && keyOf(b.nama).includes(q));
  // Cocok di lokasi (mis. "senayan" -> Senopati Suites, Senayan - Jakarta Selatan)
  const byLoc = sorted.filter((b) => !starts.includes(b) && !contains.includes(b) && keyOf(b.lokasi).includes(q));
  return [...starts, ...contains, ...byLoc].filter((b) => keyOf(b.nama) !== q || b.lokasi).slice(0, max);
}

export function findBuilding(list: Building[], nama: string): Building | undefined {
  const k = keyOf(nama);
  return k ? list.find((b) => keyOf(b.nama) === k) : undefined;
}
