import type { FontKey, WmFontKey } from './render/fonts';
import type { TemplateId } from './render/templates';

export interface Listing {
  tipe: string; // DIJUAL / DISEWAKAN
  label: string; // label kecil di atas judul, mis. APARTMENT / PENTHOUSE (kosong = otomatis)
  nama: string; // nama apartemen / judul
  lokasi: string;
  unit: string; // Studio, 1BR, 2BR, ...
  luas: string; // m²
  kt: string;
  km: string;
  lantai: string;
  view: string;
  furnish: string; // Full / Semi / Unfurnished
  fitur: string; // fasilitas lain untuk caption, mis. "private lift, a balcony"
  harga: string;
  per: string; // '' | 'bulan' | 'tahun' (khusus disewakan)
}

export type SizeKey = '3:4' | '4:5' | '1:1' | '9:16';
export type HargaFormat = 'lengkap' | 'singkat';
export type WmPos = 'pojok' | 'tengah';

export interface Settings {
  size: SizeKey;
  watermark: string;
  wmPos: WmPos;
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
  luas: '',
  kt: '',
  km: '',
  lantai: '',
  view: '',
  furnish: '',
  fitur: '',
  harga: '',
  per: 'bulan',
};

export const DEFAULT_SETTINGS: Settings = {
  size: '3:4',
  watermark: '@live_property',
  wmPos: 'pojok',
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
