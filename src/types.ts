export interface Listing {
  tipe: string; // DIJUAL / DISEWAKAN
  judul: string;
  lokasi: string;
  lt: string; // luas tanah (m²)
  lb: string; // luas bangunan (m²)
  kt: string; // kamar tidur
  km: string; // kamar mandi
}

export type SizeKey = '4:5' | '1:1' | '9:16';
export type WmPos = 'pojok' | 'tengah';

export interface Settings {
  size: SizeKey;
  watermark: string;
  wmPos: WmPos;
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
  judul: '',
  lokasi: '',
  lt: '',
  lb: '',
  kt: '',
  km: '',
};

export const DEFAULT_SETTINGS: Settings = {
  size: '4:5',
  watermark: '@live_property',
  wmPos: 'pojok',
};
