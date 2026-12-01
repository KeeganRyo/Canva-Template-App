import type { HargaFormat, Listing } from '../types';

export interface Spec {
  value: string; // "45 m²"
  label: string; // "Luas Unit"
  chip: string; // versi ringkas: "45 m²", "2 KT"
}

/** Data listing yang sudah dirapikan untuk digambar oleh template. */
export interface Model {
  tipe: string;
  label: string; // APARTMENT / PENTHOUSE
  title: string;
  location: string;
  tags: string[]; // tipe unit, furnished, view
  specs: Spec[];
  price: string;
  per: string; // "/ bulan"
}

const num = (n: number) => (Math.round(n * 100) / 100).toString().replace('.', ',');

/** Baca harga yang diketik: "1250000000", "1.250.000.000", "1,25 M", "8,5 jt", "Rp 30 M". */
export function parseHarga(raw: string): number | null {
  const t = raw.trim().replace(/^(rp|idr)\.?\s*/i, '').trim();
  if (!t) return null;
  const m = /^([\d.,]+)\s*(m|miliar|milyar|b|jt|juta|rb|ribu)?$/i.exec(t);
  if (!m) return null;
  const unit = (m[2] ?? '').toLowerCase();
  if (!unit) {
    const digits = m[1].replace(/[.,]/g, '');
    return /^\d+$/.test(digits) ? Number(digits) : null;
  }
  const n = parseFloat(m[1].replace(/\./g, '').replace(',', '.'));
  if (!isFinite(n)) return null;
  const mult = /^(m|miliar|milyar|b)$/.test(unit) ? 1e9 : /^(jt|juta)$/.test(unit) ? 1e6 : 1e3;
  return Math.round(n * mult);
}

/**
 * lengkap: "IDR 30,000,000,000"
 * singkat: "Rp 30 M", "Rp 8,5 Jt"
 * Teks yang tidak bisa dibaca sebagai angka ditampilkan apa adanya.
 */
export function formatHarga(raw: string, mode: HargaFormat = 'lengkap'): string {
  const t = raw.trim();
  if (!t) return '';
  const n = parseHarga(t);
  if (n === null) return t;
  if (mode === 'lengkap') return `IDR ${n.toLocaleString('en-US')}`;
  if (n >= 1e9) return `Rp ${num(n / 1e9)} M`;
  if (n >= 1e6) return `Rp ${num(n / 1e6)} Jt`;
  return `Rp ${n.toLocaleString('id-ID')}`;
}

function area(v: string) {
  const t = v.trim();
  return /^[\d.,]+$/.test(t) ? `${t} m²` : t;
}

function view(v: string) {
  const t = v.trim();
  if (!t) return '';
  return /view/i.test(t) ? t : `${t} View`;
}

/** Label otomatis bila kolom label dikosongkan. */
export function autoLabel(L: Listing) {
  return L.unit === 'Penthouse' ? 'PENTHOUSE' : 'APARTMENT';
}

export function buildModel(L: Listing, hargaMode: HargaFormat = 'lengkap'): Model {
  const specs: Spec[] = [];
  if (L.luas.trim()) specs.push({ value: area(L.luas), label: 'Luas Unit', chip: area(L.luas) });
  if (L.kt.trim()) specs.push({ value: L.kt.trim(), label: 'Kamar Tidur', chip: `${L.kt.trim()} KT` });
  if (L.km.trim()) specs.push({ value: L.km.trim(), label: 'Kamar Mandi', chip: `${L.km.trim()} KM` });
  if (L.lantai.trim()) specs.push({ value: L.lantai.trim(), label: 'Lantai', chip: `Lt. ${L.lantai.trim()}` });

  const sewa = L.tipe === 'DISEWAKAN';
  return {
    tipe: L.tipe.trim(),
    label: (L.label.trim() || autoLabel(L)).toUpperCase(),
    title: L.nama.trim() || 'Nama Apartemen',
    location: L.lokasi.trim(),
    tags: [L.unit.trim(), L.furnish.trim(), view(L.view)].filter(Boolean),
    specs,
    price: formatHarga(L.harga, hargaMode),
    per: sewa && L.per && L.harga.trim() ? `/ ${L.per}` : '',
  };
}
