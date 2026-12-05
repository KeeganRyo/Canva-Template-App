import { waDisplay } from './contact';
import { formatHarga, periodText, unitText } from './render';
import type { Listing, Settings } from './types';

/**
 * Caption Instagram, mengikuti format @live_property:
 *
 *   FOR SALE
 *
 *   THE PAKUBUWONO VIEW
 *   Location: Kebayoran Lama - Jakarta Selatan
 *
 *   ▪️ 2BR · 153sqm · 2 Bedrooms · 2 Bathrooms
 *   ▪️ Full Furnished, private lift, a balcony, service area
 *
 *   For inquiries and site visit, please contact:
 *   📞 Olivia · +62 822-1016-9090
 *
 *   #thepakubuwonoview #kebayoranlamajakartaselatan
 *   #apartmentforsale
 *   #jakartaselatanproperty
 *   #bestdealprice
 */

const tag = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');

const isNum = (v: string) => /^[\d.,]+$/.test(v);

function viewText(v: string, en: boolean) {
  const t = v.trim();
  if (!t) return '';
  if (/view|pemandangan/i.test(t)) return t;
  return en ? `${t} View` : `View ${t}`;
}

export function buildCaption(L: Listing, S: Settings): string {
  const en = S.captionLang === 'en';
  const sewa = L.tipe === 'DISEWAKAN';
  const out: string[] = [];

  // Status
  out.push(en ? (sewa ? 'FOR RENT' : 'FOR SALE') : sewa ? 'DISEWAKAN' : 'DIJUAL');
  out.push('');

  // Nama + lokasi
  if (L.nama.trim()) out.push(L.nama.trim().toUpperCase());
  if (L.lokasi.trim()) out.push(`${en ? 'Location' : 'Lokasi'}: ${L.lokasi.trim()}`);

  // Bullet 1: unit · luas · KT · KM
  const b1: string[] = [];
  const luas = L.luas.trim();
  const kt = L.kt.trim();
  const km = L.km.trim();
  if (unitText(L)) b1.push(unitText(L));
  if (luas) b1.push(isNum(luas) ? `${luas}${en ? 'sqm' : 'm²'}` : luas);
  if (kt) b1.push(en ? `${kt} Bedroom${kt === '1' ? '' : 's'}` : `${kt} Kamar Tidur`);
  if (km) b1.push(en ? `${km} Bathroom${km === '1' ? '' : 's'}` : `${km} Kamar Mandi`);

  // Bullet 2: furnished, lantai, view, fasilitas lain (dipisah koma)
  const b2: string[] = [];
  if (L.furnish.trim()) b2.push(L.furnish.trim());
  if (L.lantai.trim()) b2.push(en ? `Floor ${L.lantai.trim()}` : `Lantai ${L.lantai.trim()}`);
  const v = viewText(L.view, en);
  if (v) b2.push(v);
  const fitur = L.fitur.trim().replace(/^[,\s]+|[,\s]+$/g, '');
  if (fitur) b2.push(fitur);

  if (b1.length || b2.length) {
    out.push('');
    if (b1.length) out.push(`▪️ ${b1.join(' · ')}`);
    if (b2.length) out.push(`▪️ ${b2.join(', ')}`);
  }

  // Harga (opsional)
  const price = S.captionPrice ? formatHarga(L.harga, S.harga, L.mataUang ?? 'IDR') : '';
  if (price) {
    const per = sewa && periodText(L.per) ? ` ${periodText(L.per)}` : '';
    out.push('');
    out.push(`💰 ${price}${per}`);
  }

  // Kontak
  const wa = waDisplay(S.waNumber);
  const agent = S.agentName.trim();
  if (wa || agent) {
    out.push('');
    out.push(en ? 'For inquiries and site visit, please contact:' : 'Untuk info dan jadwal survei, silakan hubungi:');
    out.push(`📞 ${[agent, wa].filter(Boolean).join(' · ')}`);
  }

  // Hashtag: #nama #lokasilengkap / #apartmentforsale / #[kota]property / tambahan / #bestdealprice
  const parts = L.lokasi
    .split(/\s[-–—]\s|[,/|]/)
    .map((p) => p.trim())
    .filter(Boolean);
  const first = [tag(L.nama), tag(parts.join(''))].filter(Boolean);
  const rest = [
    en ? (sewa ? 'apartmentforrent' : 'apartmentforsale') : sewa ? 'apartemendisewakan' : 'apartemendijual',
    parts.length ? `${tag(parts[parts.length - 1])}${en ? 'property' : 'properti'}` : '',
    ...S.hashtags.split(/[\s,]+/).map((h) => tag(h.replace(/^#/, ''))),
    'bestdealprice',
  ].filter(Boolean);
  const seen = new Set<string>();
  const uniq = (xs: string[]) => xs.filter((x) => (seen.has(x) ? false : (seen.add(x), true)));
  const firstLine = uniq(first);
  const others = uniq(rest);
  if (firstLine.length || others.length) {
    out.push('');
    if (firstLine.length) out.push(firstLine.map((t) => `#${t}`).join(' '));
    others.forEach((t) => out.push(`#${t}`));
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
