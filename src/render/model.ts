import type { Listing } from '../types';

export interface Spec {
  value: string; // "45 m²"
  label: string; // "Luas Unit"
  chip: string; // versi ringkas: "45 m²", "2 KT"
}

/** Data listing yang sudah dirapikan untuk digambar oleh template. */
export interface Model {
  tipe: string;
  title: string;
  location: string;
  tags: string[]; // tipe unit, furnished, view
  specs: Spec[];
  price: string;
  per: string; // "/ bulan"
}

const num = (n: number) => (Math.round(n * 100) / 100).toString().replace('.', ',');

/** "1250000000" → "Rp 1,25 M", "8500000" → "Rp 8,5 Jt", "1,2 M" → "Rp 1,2 M". */
export function formatHarga(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  const digits = t.replace(/^rp\.?\s*/i, '').replace(/[.\s]/g, '');
  if (/^\d+$/.test(digits)) {
    const n = Number(digits);
    if (n >= 1e9) return `Rp ${num(n / 1e9)} M`;
    if (n >= 1e6) return `Rp ${num(n / 1e6)} Jt`;
    return `Rp ${n.toLocaleString('id-ID')}`;
  }
  return /^rp/i.test(t) ? t.replace(/^rp\.?\s*/i, 'Rp ') : `Rp ${t}`;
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

export function buildModel(L: Listing): Model {
  const specs: Spec[] = [];
  if (L.luas.trim()) specs.push({ value: area(L.luas), label: 'Luas Unit', chip: area(L.luas) });
  if (L.kt.trim()) specs.push({ value: L.kt.trim(), label: 'Kamar Tidur', chip: `${L.kt.trim()} KT` });
  if (L.km.trim()) specs.push({ value: L.km.trim(), label: 'Kamar Mandi', chip: `${L.km.trim()} KM` });
  if (L.lantai.trim()) specs.push({ value: L.lantai.trim(), label: 'Lantai', chip: `Lt. ${L.lantai.trim()}` });

  const sewa = L.tipe === 'DISEWAKAN';
  return {
    tipe: L.tipe.trim(),
    title: L.nama.trim() || 'Nama Apartemen',
    location: L.lokasi.trim(),
    tags: [L.unit.trim(), L.furnish.trim(), view(L.view)].filter(Boolean),
    specs,
    price: formatHarga(L.harga),
    per: sewa && L.per && L.harga.trim() ? `/ ${L.per}` : '',
  };
}
