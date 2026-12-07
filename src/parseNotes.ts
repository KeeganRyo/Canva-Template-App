import type { Currency, Listing, UnitVariant } from './types';

/**
 * Membaca catatan mentah agen (teks bebas dari WhatsApp/Notes) dan mengisi kolom listing.
 * Sifatnya perkiraan: hasil selalu ditampilkan untuk dicek sebelum dipakai.
 *
 * Contoh yang dikenali:
 *   "Lamaison Barito"                              → nama (baris pertama tanpa angka)
 *   "Lantai 8- lantai 12"                          → lantai "8–12"
 *   "2BR - 127 sqm - 1850 / month exc vat tax"     → tipe unit 2BR, 127 m², harga 1850, / month, Excl. VAT
 *   "Additional cost sewa lot park : Rp 1 juta"    → info tambahan
 *   baris lain                                     → catatan pribadi (tidak ikut posting)
 */

export interface ParseResult {
  patch: Partial<Listing>;
  filled: string[]; // ringkasan kolom yang terisi, untuk ditampilkan
  privateLines: string[]; // baris yang dipindah ke catatan pribadi
}

const UNIT_RE = /(\d)\s*(\+\s*1)?\s*(?:br|bedrooms?|kt|kamar)\b/i;
const AREA_RE = /(\d+(?:[.,]\d+)?)\s*(?:sqm|sq\.?\s*m|m2|m²|meter)/i;
const PERIOD_RE = /\/\s*(month|mo|bulan|bln|year|yr|tahun|thn|week|minggu|night|malam)\b|\bper\s+(month|year|bulan|tahun|week|night)\b/i;
const INFO_RE = /park|parkir|\blot\b|motor|management|maintenance|service charge|\bipl\b|deposit|biaya|cost|fee|fasilitas|facilit|security|keamanan|pool|gym/i;
const LOCATION_HINT = /jakarta|jaksel|jakbar|jakpus|jakut|jaktim|tangerang|bsd|bekasi|depok|bogor|bali|surabaya|bandung|kebayoran|senopati|sudirman|kuningan|scbd|menteng|kemang|simprug|pondok indah|pik/i;

function periodFrom(m: RegExpMatchArray | null): string {
  if (!m) return '';
  const w = (m[1] || m[2] || '').toLowerCase();
  if (/^(month|mo)$/.test(w)) return '/ month';
  if (/^(bulan|bln)$/.test(w)) return '/ bulan';
  if (/^(year|yr)$/.test(w)) return '/ year';
  if (/^(tahun|thn)$/.test(w)) return '/ tahun';
  if (/^(week|minggu)$/.test(w)) return '/ week';
  return '/ night';
}

/** Ambil angka harga dari sisa baris setelah tipe & luas dibuang. */
function priceFrom(rest: string): { raw: string; cur: Currency | null } | null {
  const cur: Currency | null = /\b(usd|us\$)\b|\$/i.test(rest) ? 'USD' : /\b(rp|idr|juta|jt|miliar|milyar|m\b)/i.test(rest) ? 'IDR' : null;
  const m = /(?:rp\.?|idr|usd|us\$|\$)?\s*(\d[\d.,]*)\s*(k|rb|ribu|jt|juta|m|mio|miliar|milyar|b|bn)?\b/i.exec(rest);
  if (!m) return null;
  return { raw: `${m[1]}${m[2] ? ` ${m[2]}` : ''}`.trim(), cur };
}

export function parseNotes(text: string, current: Listing): ParseResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const patch: Partial<Listing> = {};
  const filled: string[] = [];
  const variants: UnitVariant[] = [];
  const info: string[] = [];
  const priv: string[] = [];
  let period = '';
  let currency: Currency | null = null;
  const notes = new Set<string>();

  lines.forEach((line, i) => {
    const lower = line.toLowerCase();
    if (/\bexc(l|luding)?\.?\s*(vat|ppn|tax|pajak)/i.test(line)) notes.add('Excl. VAT');
    else if (/\binc(l|luding)?\.?\s*(vat|ppn|tax|pajak)/i.test(line)) notes.add('Incl. VAT');
    if (/\bnego/i.test(line)) notes.add('Negotiable');

    // Ruangan +1: study room / kamar ART
    if (/\bstudy\b|ruang kerja/i.test(line) && !UNIT_RE.test(line.replace(/kamar/i, ''))) {
      patch.plus1 = true;
      patch.plus1Type = 'study';
      return;
    }
    if (/maid'?s? ?room|kamar (art|pembantu|asisten)/i.test(line)) {
      patch.plus1 = true;
      patch.plus1Type = 'art';
      return;
    }
    // Jumlah kamar tidur saja: "1 kamar tidur", "2 bedrooms"
    const ktOnly = /^(\d)\s*(kamar tidur|kt|bedrooms?|br)\b[^\d]*$/i.exec(line);
    if (ktOnly) {
      patch.kt = ktOnly[1];
      if (!current.unit && !patch.unit) patch.unit = `${ktOnly[1]}BR`;
      return;
    }
    // Luas saja: "68 sqm", "Luas 120 m2"
    const areaOnly = AREA_RE.exec(line);
    if (areaOnly && !UNIT_RE.test(line) && !/\d{4,}/.test(line.replace(areaOnly[0], ''))) {
      patch.luas = areaOnly[1];
      return;
    }
    // Jumlah kamar mandi saja: "1 kamar mandi", "2 bathrooms"
    const kmOnly = /^(\d)\s*(kamar mandi|km|bathrooms?|ba)\b[^\d]*$/i.exec(line);
    if (kmOnly) {
      patch.km = kmOnly[1];
      return;
    }
    // Nama: baris pertama tanpa angka
    if (i === 0 && !/\d/.test(line) && !patch.nama) {
      patch.nama = line;
      return;
    }
    // Lantai
    const fl = /(?:lantai|lt\.?|floor|fl\.?)\s*(\d+)\s*(?:-|–|s\/d|sampai|to)\s*(?:lantai|lt\.?|floor|fl\.?)?\s*(\d+)/i.exec(line)
      ?? /(?:lantai|lt\.?|floor|fl\.?)\s*(\d+)\b/i.exec(line);
    if (fl && !UNIT_RE.test(line)) {
      patch.lantai = fl[2] ? `${fl[1]}–${fl[2]}` : fl[1];
      return;
    }
    // Tipe unit: "2BR - 127 sqm - 1850 / month"
    const u = UNIT_RE.exec(line);
    const a = AREA_RE.exec(line);
    if (u && (a || /\d{3,}/.test(line.replace(UNIT_RE, '')))) {
      let rest = line.replace(UNIT_RE, ' ');
      if (a) rest = rest.replace(AREA_RE, ' ');
      rest = rest.replace(PERIOD_RE, ' ').replace(/\b(exc|excl|inc|incl)\w*\.?\s*(vat|ppn|tax|pajak)(\s*tax)?/gi, ' ');
      const p = priceFrom(rest);
      variants.push({ unit: `${u[1]}${u[2] ? '+1' : ''}BR`, luas: a ? a[1] : '', harga: p?.raw ?? '' });
      if (p?.cur && !currency) currency = p.cur;
      if (!period) period = periodFrom(line.match(PERIOD_RE));
      return;
    }
    // Lokasi
    if (!patch.lokasi && LOCATION_HINT.test(line) && !/\d/.test(line) && line.length < 60) {
      patch.lokasi = line;
      return;
    }
    // Info tambahan (parkir, biaya, management, fasilitas)
    if (INFO_RE.test(lower)) {
      info.push(
        line
          .replace(/\s*:\s*/g, ': ')
          .replace(/\s*\)\s*(?=\S)/g, (m) => (line.includes('(') ? m : ', '))
          .replace(/\s*\)\s*$/g, (m) => (line.includes('(') ? m : '')),
      );
      return;
    }
    // Sisanya: catatan pribadi (jangan sampai ikut posting)
    priv.push(line);
  });

  if (patch.nama) filled.push(`Nama: ${patch.nama}`);
  if (patch.kt) filled.push(`Kamar tidur: ${patch.kt}${patch.unit ? ` (tipe ${patch.unit})` : ''}`);
  if (patch.km) filled.push(`Kamar mandi: ${patch.km}`);
  if (patch.luas && !patch.variants) filled.push(`Luas: ${patch.luas} m²`);
  if (patch.plus1) filled.push(`+1 ${patch.plus1Type === 'study' ? 'study room' : 'kamar ART'}`);
  if (patch.lokasi) filled.push(`Lokasi: ${patch.lokasi}`);
  if (patch.lantai) filled.push(`Lantai: ${patch.lantai}`);

  if (variants.length) {
    // Mata uang: dari teks, atau perkiraan (angka sewa kecil seperti 1850 / month = USD)
    if (!currency) {
      const n = Math.max(...variants.map((v) => parseFloat(v.harga.replace(/[^\d.]/g, '')) || 0));
      currency = n > 0 && n < 100000 && /k|rb|ribu|jt|juta|m\b/i.test(variants.map((v) => v.harga).join(' ')) === false ? 'USD' : 'IDR';
    }
    patch.mataUang = currency;
    if (variants.length === 1) {
      patch.unit = variants[0].unit.replace('+1', '');
      patch.plus1 = variants[0].unit.includes('+1');
      patch.luas = variants[0].luas;
      patch.harga = variants[0].harga;
      patch.variants = [];
      filled.push(`Tipe unit: ${variants[0].unit}${variants[0].luas ? ` · ${variants[0].luas} m²` : ''}${variants[0].harga ? ` · ${variants[0].harga}` : ''}`);
    } else {
      patch.variants = variants;
      patch.unit = '';
      patch.luas = '';
      patch.harga = '';
      filled.push(`${variants.length} tipe unit: ${variants.map((v) => `${v.unit} ${v.luas ? `${v.luas} m²` : ''} ${v.harga}`.replace(/\s+/g, ' ').trim()).join(' | ')}`);
    }
    filled.push(`Mata uang: ${currency}${currency === 'USD' ? ' (perkiraan, cek lagi)' : ''}`);
  }
  if (period) {
    patch.tipe = 'DISEWAKAN';
    patch.per = period;
    filled.push(`Disewakan, periode ${period}`);
  }
  if (notes.size) {
    const existing = (current.hargaNote ?? '').split(' · ').map((x) => x.trim()).filter(Boolean);
    patch.hargaNote = [...new Set([...existing, ...notes])].join(' · ');
    filled.push(`Keterangan harga: ${patch.hargaNote}`);
  }
  if (info.length) {
    patch.infoTambahan = info.join('\n');
    filled.push(`Info tambahan: ${info.length} baris`);
  }
  if (priv.length) {
    patch.catatan = [current.catatan?.trim(), ...priv].filter(Boolean).join('\n');
  }
  return { patch, filled, privateLines: priv };
}
