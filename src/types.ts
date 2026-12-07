import type { FontKey, WmFontKey } from './render/fonts';
import type { TemplateId } from './render/templates';

/** Satu tipe unit dalam proyek yang punya beberapa tipe (mis. 2BR 127 m² & 3BR 169 m²). */
export interface UnitVariant {
  unit: string; // "2BR"
  luas: string; // "127"
  harga: string; // "1850"
  plus1?: '' | 'art' | 'study'; // +1 kamar ART / study room -> "2+1BR"
}

export interface Listing {
  tipe: string; // DIJUAL / DISEWAKAN
  label: string; // label kecil di atas judul, mis. APARTMENT / PENTHOUSE (kosong = otomatis)
  nama: string; // nama apartemen / judul
  lokasi: string;
  unit: string; // Studio, 1BR, 2BR, ...
  plus1: boolean; // +1 ruangan: 2BR -> 2+1BR
  plus1Type: 'art' | 'study'; // jenis ruangan +1: kamar ART (maid's room) atau study room
  luas: string; // m²
  kt: string;
  km: string;
  lantai: string;
  view: string;
  furnish: string; // Full / Semi / Unfurnished
  fitur: string; // fasilitas lain untuk caption, mis. "private lift, a balcony"
  harga: string;
  mataUang: Currency;
  hargaNote: string; // keterangan harga, mis. "Negotiable · Excl. VAT" ('' = tanpa)
  variants: UnitVariant[]; // beberapa tipe unit (kosong = satu tipe, pakai unit/luas/harga)
  infoTambahan: string; // satu info per baris, tampil sebagai ▪️ di caption
  catatan: string; // catatan pribadi: TIDAK pernah ikut ke gambar maupun caption
  per: string; // teks periode sewa persis seperti tampil, mis. "/ month" ('' = tanpa; nilai lama 'bulan'/'tahun' tetap didukung)
}

export type SizeKey = '3:4' | '4:5' | '1:1' | '9:16';
export type HargaFormat = 'lengkap' | 'singkat';
export type Currency = 'IDR' | 'USD';
export type WmPos = 'pojok' | 'tengah'; // dipakai template (pojok = posisi bawaan template)
export type WmPlace =
  | 'otomatis'
  | 'kiri-atas'
  | 'tengah-atas'
  | 'kanan-atas'
  | 'kiri-bawah'
  | 'tengah-bawah'
  | 'kanan-bawah'
  | 'tengah'
  | 'pola';
export type WmSize = 'kecil' | 'sedang' | 'besar';

export interface Settings {
  size: SizeKey;
  watermark: string;
  wmPos: WmPlace | 'pojok'; // 'pojok' = nilai lama, sama dengan otomatis
  wmCaps: boolean; // gaya kapital kecil berjarak (seperti tulisan lokasi)
  wmSize: WmSize;
  wmFont: WmFontKey | 'auto';
  template: TemplateId;
  font: FontKey | 'auto';
  harga: HargaFormat;
  autoEnhance: boolean; // perbaiki foto otomatis saat upload
  closing: boolean; // tambah slide penutup
  closingText: string;
  agentName: string;
  waNumber: string;
  captionLang: CaptionLang;
  hashtags: string; // hashtag tambahan
  captionPrice: boolean; // sertakan harga di caption
}

export interface PhotoVersion {
  full: HTMLCanvasElement; // maks 2560px, dipakai saat export
  preview: HTMLCanvasElement; // maks 1400px, untuk preview cepat
}

export interface Photo {
  id: string;
  name: string;
  orig: PhotoVersion;
  enh: PhotoVersion | null; // versi yang sudah diperbaiki (dibuat saat pertama kali dipakai)
  enhanced: boolean;
  full: HTMLCanvasElement; // versi aktif (asli / diperbaiki)
  preview: HTMLCanvasElement;
  fx: number; // titik fokus horizontal 0..1
  fy: number; // titik fokus vertikal 0..1
  room: string; // label ruangan, mis. "Living Room"
}

export type CaptionLang = 'en' | 'id';

export const EMPTY_LISTING: Listing = {
  tipe: 'DIJUAL',
  label: '',
  nama: '',
  lokasi: '',
  unit: '',
  plus1: false,
  plus1Type: 'art',
  luas: '',
  kt: '',
  km: '',
  lantai: '',
  view: '',
  furnish: '',
  fitur: '',
  harga: '',
  mataUang: 'IDR',
  hargaNote: '',
  variants: [],
  infoTambahan: '',
  catatan: '',
  per: '/ month',
};

export const DEFAULT_SETTINGS: Settings = {
  size: '3:4',
  watermark: '@live_property',
  wmPos: 'otomatis',
  wmCaps: true,
  wmSize: 'sedang',
  wmFont: 'auto',
  template: 'signature',
  font: 'auto',
  harga: 'lengkap',
  autoEnhance: false,
  closing: true,
  closingText: 'For Viewing & Inquiry',
  agentName: '',
  waNumber: '',
  captionLang: 'en',
  hashtags: '',
  captionPrice: false,
};
