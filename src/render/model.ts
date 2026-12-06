import type { Currency, HargaFormat, Listing } from '../types';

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
const numEn = (n: number) => (Math.round(n * 100) / 100).toString();

/** Pilihan periode sewa (teks tampil persis seperti ini). */
export const PERIODS = ['/ month', 'per month', '/ mo', '/ year', 'per year', '/ yr', '/ week', '/ night', '/ bulan', '/ tahun'];

/** Pilihan keterangan harga. */
export const PRICE_NOTES = ['Negotiable', 'Nego', 'Best Price', 'Harga Nego'];

/**
 * Teks setelah harga: periode sewa (bila disewakan) + keterangan harga.
 * Contoh: "/ month · Negotiable", "· Negotiable".
 */
export function priceSuffix(L: Listing): string {
  if (!L.harga.trim()) return '';
  const period = L.tipe === 'DISEWAKAN' ? periodText(L.per) : '';
  const note = (L.hargaNote ?? '').trim();
  return [period, note ? `· ${note}` : ''].filter(Boolean).join(' ');
}

/** Teks periode sewa; nilai lama 'bulan' / 'tahun' diubah ke "/ bulan" / "/ tahun". */
export function periodText(per: string): string {
  const p = (per ?? '').trim();
  if (p === 'bulan' || p === 'tahun') return `/ ${p}`;
  return p;
}

/**
 * Baca harga yang diketik.
 * IDR: "1250000000", "1.250.000.000", "1,25 M" (miliar), "8,5 jt", "Rp 30 M".
 * USD: "850000", "850,000", "850k", "1.2m" (juta), "$1.5M", "2b".
 */
export function parseHarga(raw: string, cur: Currency = 'IDR'): number | null {
  const t = raw.trim().replace(/^(rp|idr|usd|us\$|\$)\.?\s*/i, '').trim();
  if (!t) return null;
  const m = /^([\d.,]+)\s*(m|mn|mio|miliar|milyar|b|bn|jt|juta|rb|ribu|k)?$/i.exec(t);
  if (!m) return null;
  const unit = (m[2] ?? '').toLowerCase();
  if (cur === 'USD') {
    // Format Inggris: koma = ribuan, titik = desimal
    const n = parseFloat(m[1].replace(/,/g, ''));
    if (!isFinite(n)) return null;
    const mult = /^(k|rb|ribu)$/.test(unit) ? 1e3 : /^(m|mn|mio|jt|juta)$/.test(unit) ? 1e6 : /^(b|bn|miliar|milyar)$/.test(unit) ? 1e9 : 1;
    return Math.round(n * mult);
  }
  if (!unit) {
    const digits = m[1].replace(/[.,]/g, '');
    return /^\d+$/.test(digits) ? Number(digits) : null;
  }
  const n = parseFloat(m[1].replace(/\./g, '').replace(',', '.'));
  if (!isFinite(n)) return null;
  const mult = /^(m|miliar|milyar|b|bn)$/.test(unit) ? 1e9 : /^(jt|juta|mn|mio)$/.test(unit) ? 1e6 : 1e3;
  return Math.round(n * mult);
}

/**
 * IDR lengkap: "IDR 30,000,000,000"   singkat: "Rp 30 M", "Rp 8,5 Jt"
 * USD lengkap: "USD 850,000"          singkat: "$850K", "$1.2M"
 * Teks yang tidak bisa dibaca sebagai angka ditampilkan apa adanya.
 */
export function formatHarga(raw: string, mode: HargaFormat = 'lengkap', cur: Currency = 'IDR'): string {
  const t = raw.trim();
  if (!t) return '';
  const n = parseHarga(t, cur);
  if (n === null) return t;
  if (cur === 'USD') {
    if (mode === 'lengkap') return `USD ${n.toLocaleString('en-US')}`;
    if (n >= 1e9) return `$${numEn(n / 1e9)}B`;
    if (n >= 1e6) return `$${numEn(n / 1e6)}M`;
    if (n >= 1e4) return `$${numEn(n / 1e3)}K`;
    return `$${n.toLocaleString('en-US')}`;
  }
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

/** Tipe unit untuk ditampilkan: 2BR + (+1 kamar ART) -> "2+1BR". */
export function unitText(L: Listing): string {
  const u = L.unit.trim();
  if (!u || !L.plus1) return u;
  const n = /^(\d+)\s*BR$/i.exec(u)?.[1];
  return n ? `${n}+1BR` : `${u} +1`;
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

  return {
    tipe: L.tipe.trim(),
    label: (L.label.trim() || autoLabel(L)).toUpperCase(),
    title: L.nama.trim() || 'Nama Apartemen',
    location: L.lokasi.trim(),
    tags: [unitText(L), L.furnish.trim(), view(L.view)].filter(Boolean),
    specs,
    price: formatHarga(L.harga, hargaMode, L.mataUang ?? 'IDR'),
    per: priceSuffix(L),
  };
}
