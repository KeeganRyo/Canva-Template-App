import type { Currency, HargaFormat, Listing, UnitVariant } from '../types';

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

/** Pilihan keterangan harga (bisa dipilih lebih dari satu). */
export const PRICE_NOTES = ['Negotiable', 'Nego', 'Best Price', 'Harga Nego', 'Excl. VAT', 'Incl. VAT'];

/**
 * Teks setelah harga: periode sewa (bila disewakan) + keterangan harga.
 * Contoh: "/ month · Negotiable", "· Negotiable".
 */
export function priceSuffix(L: Listing): string {
  const multi = multiUnits(L);
  if (multi ? !multi.some((v) => v.harga.trim()) : !L.harga.trim()) return '';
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

/** Singkatan wilayah yang diperpanjang. */
const AREA_ABBR: Record<string, string> = {
  jaksel: 'Jakarta Selatan',
  jakbar: 'Jakarta Barat',
  jakpus: 'Jakarta Pusat',
  jakut: 'Jakarta Utara',
  jaktim: 'Jakarta Timur',
};
/** Singkatan yang selalu ditulis kapital. */
const KEEP_UPPER = new Set(['scbd', 'bsd', 'pik', 'cbd', 'tb', 'gbk', 'ui', 'dki', 'jl', 'rt', 'rw']);

/**
 * Rapikan penulisan lokasi: "kebayoran lama - jakarta selatan" -> "Kebayoran Lama - Jakarta Selatan".
 * Singkatan (SCBD, BSD, PIK) tetap kapital; "jaksel" -> "Jakarta Selatan";
 * kata dengan huruf campuran (mis. "McKinley") dibiarkan apa adanya.
 */
export function formatLocation(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .split(/(\s+|[-–—/,|()])/)
    .map((tok) => {
      if (!tok || /^(\s+|[-–—/,|()])$/.test(tok)) return tok;
      const lower = tok.toLowerCase();
      const bare = lower.replace(/\.$/, '');
      if (AREA_ABBR[bare]) return AREA_ABBR[bare];
      if (KEEP_UPPER.has(bare)) return bare === 'jl' ? `Jl${tok.endsWith('.') ? '.' : ''}` : tok.toUpperCase();
      if (/\d/.test(tok)) return tok;
      if (tok === lower || tok === tok.toUpperCase()) return tok.charAt(0).toUpperCase() + lower.slice(1);
      return tok;
    })
    .join('');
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

/** Tipe unit untuk ditampilkan: 1BR + (+1 study room / kamar ART) -> "1+1BR". */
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

/** Tipe unit yang terisi. */
export function activeVariants(L: Listing): UnitVariant[] {
  return (L.variants ?? []).filter((v) => v.unit.trim() || v.luas.trim() || v.harga.trim());
}

/** Beberapa tipe unit (≥ 2 baris terisi), atau null bila listing satu tipe. */
export function multiUnits(L: Listing): UnitVariant[] | null {
  const v = activeVariants(L);
  return v.length >= 2 ? v : null;
}

/** Bila hanya satu baris tipe unit terisi, pakai sebagai data utama. */
export function effectiveListing(L: Listing): Listing {
  const v = activeVariants(L);
  if (v.length !== 1) return L;
  const p1 = v[0].plus1 ? { plus1: true, plus1Type: v[0].plus1 } : {};
  return { ...L, unit: v[0].unit || L.unit, luas: v[0].luas || L.luas, harga: v[0].harga || L.harga, ...p1 };
}

const toNum = (v: string) => {
  const n = parseFloat(v.trim().replace(',', '.'));
  return Number.isFinite(n) && /^[\d.,]+$/.test(v.trim()) ? n : null;
};

/** "127–169 m²" dari beberapa tipe unit. */
export function areaRange(vs: UnitVariant[]): string {
  const ns = vs.map((v) => toNum(v.luas)).filter((n): n is number => n !== null);
  if (!ns.length) return '';
  const lo = Math.min(...ns);
  const hi = Math.max(...ns);
  return lo === hi ? `${lo} m²` : `${lo}–${hi} m²`;
}

/** "2BR & 3BR" dari beberapa tipe unit. */
/** Nama tipe unit satu baris: "2BR" + (+1) -> "2+1BR". */
export function variantUnitText(v: UnitVariant): string {
  const u = v.unit.trim();
  if (!u || !v.plus1) return u;
  if (/\+\s*1/.test(u)) return u; // sudah diketik "2+1BR"
  const n = /^(\d+)\s*BR$/i.exec(u)?.[1];
  return n ? `${n}+1BR` : `${u} +1`;
}

export function unitsJoined(vs: UnitVariant[]): string {
  return [...new Set(vs.map(variantUnitText).filter(Boolean))].join(' & ');
}

/** Harga termurah di antara tipe unit (teks mentah, untuk diformat). */
export function minPriceRaw(vs: UnitVariant[], cur: Currency): string {
  let best: { raw: string; n: number } | null = null;
  for (const v of vs) {
    const n = parseHarga(v.harga, cur);
    if (n !== null && (!best || n < best.n)) best = { raw: v.harga, n };
  }
  return best?.raw ?? '';
}

export function buildModel(listing: Listing, hargaMode: HargaFormat = 'lengkap'): Model {
  const L = effectiveListing(listing);
  const multi = multiUnits(L);
  const cur = L.mataUang ?? 'IDR';
  const specs: Spec[] = [];
  const luas = multi ? areaRange(multi) : L.luas.trim() ? area(L.luas) : '';
  if (luas) specs.push({ value: luas, label: 'Luas Unit', chip: luas });
  if (L.kt.trim()) specs.push({ value: L.kt.trim(), label: 'Kamar Tidur', chip: `${L.kt.trim()} KT` });
  // Ruangan +1 ikut tampil di baris spesifikasi semua template (sejajar KT/KM)
  if (!multi && L.plus1 && L.unit.trim() !== 'Studio') {
    specs.push(
      (L.plus1Type ?? 'art') === 'study'
        ? { value: '1', label: 'Study Room', chip: '1 Study' }
        : { value: '1', label: 'Kamar ART', chip: '1 ART' },
    );
  }
  if (L.km.trim()) specs.push({ value: L.km.trim(), label: 'Kamar Mandi', chip: `${L.km.trim()} KM` });
  if (L.lantai.trim()) specs.push({ value: L.lantai.trim(), label: 'Lantai', chip: `Lt. ${L.lantai.trim()}` });

  return {
    tipe: L.tipe.trim(),
    label: (L.label.trim() || autoLabel(L)).toUpperCase(),
    title: L.nama.trim() || 'Nama Apartemen',
    location: L.lokasi.trim(), // cover: apa adanya (format lokasi hanya untuk caption)
    tags: [multi ? unitsJoined(multi) : unitText(L), L.furnish.trim(), view(L.view)].filter(Boolean),
    specs,
    price: multi
      ? minPriceRaw(multi, cur) && `From ${formatHarga(minPriceRaw(multi, cur), hargaMode, cur)}`
      : formatHarga(L.harga, hargaMode, cur),
    per: priceSuffix(L),
  };
}
