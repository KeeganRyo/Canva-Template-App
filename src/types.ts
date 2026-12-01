import type { FontKey } from './render/fonts';
import type { TemplateId } from './render/templates';

export interface Listing {
  tipe: string; // DIJUAL / DISEWAKAN
  nama: string; // nama apartemen / judul
  lokasi: string;
  unit: string; // Studio, 1BR, 2BR, ...
  luas: string; // m²
  kt: string;
  km: string;
  lantai: string;
  view: string;
  furnish: string; // Full / Semi / Unfurnished
  harga: string;
  per: string; // '' | 'bulan' | 'tahun' (khusus disewakan)
}

export type SizeKey = '4:5' | '1:1' | '9:16';
export type WmPos = 'pojok' | 'tengah';

export interface Settings {
  size: SizeKey;
  watermark: string;
  wmPos: WmPos;
  template: TemplateId;
  font: FontKey | 'auto';
}

export interface Photo {
  id: string;
  name: string;
  full: HTMLImageElement; // resolusi asli, dipakai saat export
  preview: HTMLCanvasElement; // versi kecil untuk preview cepat
  url: string;
  fx: number; // titik fokus horizontal 0..1
  fy: number; // titik fokus vertikal 0..1
}

export const EMPTY_LISTING: Listing = {
  tipe: 'DIJUAL',
  nama: '',
  lokasi: '',
  unit: '',
  luas: '',
  kt: '',
  km: '',
  lantai: '',
  view: '',
  furnish: '',
  harga: '',
  per: 'bulan',
};

export const DEFAULT_SETTINGS: Settings = {
  size: '4:5',
  watermark: '@live_property',
  wmPos: 'pojok',
  template: 'elegan',
  font: 'auto',
};
