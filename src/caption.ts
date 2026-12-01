import { waDisplay, waLink } from './contact';
import { autoLabel, formatHarga } from './render';
import type { Listing, Settings } from './types';

const tag = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');

function viewText(v: string, lang: 'en' | 'id') {
  const t = v.trim();
  if (!t) return '';
  if (/view|pemandangan/i.test(t)) return t;
  return lang === 'en' ? `${t} View` : `View ${t}`;
}

function unique<T>(xs: T[]) {
  return [...new Set(xs)];
}

/** Caption Instagram dari data listing. */
export function buildCaption(L: Listing, S: Settings): string {
  const en = S.captionLang === 'en';
  const lang = en ? 'en' : 'id';
  const sewa = L.tipe === 'DISEWAKAN';
  const kind = (L.label.trim() || autoLabel(L)).toUpperCase();
  const lines: string[] = [];

  // Judul
  const status = en ? (sewa ? 'FOR RENT' : 'FOR SALE') : sewa ? 'DISEWAKAN' : 'DIJUAL';
  const kindText = en ? kind : kind === 'APARTMENT' ? 'APARTEMEN' : kind;
  lines.push(`${kindText} ${status}`);
  if (L.nama.trim()) lines.push(L.nama.trim().toUpperCase());
  if (L.lokasi.trim()) lines.push(`📍 ${L.lokasi.trim()}`);
  lines.push('');

  // Spesifikasi
  const spec: string[] = [];
  if (L.unit.trim()) spec.push(L.unit.trim());
  if (L.luas.trim()) spec.push(/^[\d.,]+$/.test(L.luas.trim()) ? `${L.luas.trim()} ${en ? 'sqm' : 'm²'}` : L.luas.trim());
  if (L.kt.trim()) spec.push(en ? `${L.kt.trim()} Bedroom${L.kt.trim() === '1' ? '' : 's'}` : `${L.kt.trim()} Kamar Tidur`);
  if (L.km.trim()) spec.push(en ? `${L.km.trim()} Bathroom${L.km.trim() === '1' ? '' : 's'}` : `${L.km.trim()} Kamar Mandi`);
  if (spec.length) lines.push(`▪️ ${spec.join(' · ')}`);
  const extra: string[] = [];
  if (L.lantai.trim()) extra.push(en ? `Floor ${L.lantai.trim()}` : `Lantai ${L.lantai.trim()}`);
  if (L.furnish.trim()) extra.push(L.furnish.trim());
  const v = viewText(L.view, lang);
  if (v) extra.push(v);
  if (extra.length) lines.push(`▪️ ${extra.join(' · ')}`);

  // Harga
  const price = formatHarga(L.harga, S.harga);
  if (price) {
    const per = sewa && L.per ? (en ? (L.per === 'bulan' ? ' / month' : ' / year') : ` / ${L.per}`) : '';
    if (spec.length || extra.length) lines.push('');
    lines.push(`💰 ${price}${per}`);
  }

  // Kontak
  const wa = waDisplay(S.waNumber);
  const agent = S.agentName.trim();
  if (wa || agent) {
    lines.push('');
    lines.push(en ? 'For viewing & inquiry:' : 'Info & jadwal viewing:');
    if (agent && wa) lines.push(`📞 ${agent} · ${wa}`);
    else if (wa) lines.push(`📞 ${wa}`);
    else lines.push(`📞 ${agent}`);
    const link = waLink(S.waNumber);
    if (link) lines.push(link.replace('https://', ''));
  }

  // Hashtag
  const handle = S.watermark.trim().replace(/^@/, '');
  const locParts = L.lokasi
    .split(/[,/]/)
    .map((p) => tag(p))
    .filter((p) => p.length > 2);
  const generic = en
    ? [sewa ? 'apartmentforrent' : 'apartmentforsale', 'jakartaapartment', 'luxuryapartment', 'jakartaproperty']
    : [sewa ? 'apartemendisewakan' : 'apartemendijual', 'apartemenjakarta', 'propertijakarta', 'apartemenmewah'];
  const user = S.hashtags
    .split(/[\s,]+/)
    .map((h) => tag(h.replace(/^#/, '')))
    .filter(Boolean);
  const tags = unique([tag(L.nama), ...locParts, ...generic, tag(handle), ...user].filter(Boolean)).map((t) => `#${t}`);
  if (tags.length) {
    lines.push('');
    lines.push(tags.join(' '));
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
