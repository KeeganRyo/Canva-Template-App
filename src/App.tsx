import { useEffect, useRef, useState } from 'react';
import {
  coverRect,
  FONTS,
  autoLabel,
  formatHarga,
  formatLocation,
  unitText,
  periodText,
  PERIODS,
  PRICE_NOTES,
  priceSuffix,
  multiUnits,
  variantUnitText,
  areaRange,
  minPriceRaw,
  loadAllFonts,
  placeholderPhoto,
  renderClosing,
  renderSlide,
  resolveFont,
  SIZES,
  srcSize,
  TEMPLATE_LIST,
  WM_FONTS,
  type FontKey,
  type WmFontKey,
  type Rect,
  type Src,
} from './render';
import { findBuilding, forgetBuilding, loadBuildings, rememberBuilding, saveBuildings, suggestBuildings, type Building } from './buildings';
import { buildCaption } from './caption';
import { parseNotes, type ParseResult } from './parseNotes';
import {
  canShareFiles,
  closingToBlob,
  download,
  fileName,
  loadPhoto,
  renderAll,
  renderToBlob,
  setEnhanced,
  slideCount,
  slug,
  zipFiles,
} from './photos';
import { InstallButton } from './pwa';
import { DEFAULT_SETTINGS, EMPTY_LISTING, type Listing, type Photo, type Settings, type SizeKey, type UnitVariant, type WmPlace } from './types';

function useStored<T extends object>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...initial, ...JSON.parse(raw) } : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* penyimpanan tidak tersedia */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const UNITS = ['Studio', '1BR', '2BR', '3BR', '4BR', 'Penthouse'];
const FURNISH = ['Full Furnished', 'Semi Furnished', 'Unfurnished'];
const ROOMS = ['Living Room', 'Dining Room', 'Kitchen', 'Master Bedroom', 'Bedroom', 'Bathroom', 'Balcony', 'View', 'Study Room', 'Lobby', 'Swimming Pool', 'Gym'];
const CLOSING = '__closing';
const WM_PLACES: [WmPlace, string, string][] = [
  ['kiri-atas', '↖', 'Kiri atas'],
  ['tengah-atas', '↑', 'Tengah atas'],
  ['kanan-atas', '↗', 'Kanan atas'],
  ['otomatis', '✦', 'Otomatis'],
  ['tengah', '◎', 'Tengah besar'],
  ['pola', '▦', 'Pola berulang'],
  ['kiri-bawah', '↙', 'Kiri bawah'],
  ['tengah-bawah', '↓', 'Tengah bawah'],
  ['kanan-bawah', '↘', 'Kanan bawah'],
];

/* ---------- Kanvas preview yang dipakai ulang (stage, thumbnail, kartu template) ---------- */
interface SlideCanvasProps extends React.CanvasHTMLAttributes<HTMLCanvasElement> {
  src: Src;
  fx: number;
  fy: number;
  index: number;
  total: number;
  listing: Listing;
  settings: Settings;
  width: number;
  fontsReady: boolean;
  rectRef?: React.MutableRefObject<Rect | null>;
  canvasRef?: React.RefObject<HTMLCanvasElement>;
  room?: string;
}

function SlideCanvas({ src, fx, fy, index, total, listing, settings, width, fontsReady, rectRef, canvasRef, room, ...rest }: SlideCanvasProps) {
  const own = useRef<HTMLCanvasElement>(null);
  const ref = canvasRef ?? own;
  const { w, h } = SIZES[settings.size];
  const height = Math.round((width * h) / w);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = width;
    c.height = height;
    const r = renderSlide(c.getContext('2d')!, src, { W: width, H: height, size: settings.size, index, total, listing, settings, fx, fy, room });
    if (rectRef) rectRef.current = r;
  }, [ref, src, fx, fy, index, total, listing, settings, width, height, fontsReady, rectRef, room]);
  return <canvas ref={ref} {...rest} />;
}

/** Kanvas slide penutup (kontak + QR). */
function ClosingCanvas({
  cover,
  listing,
  settings,
  width,
  fontsReady,
  ...rest
}: { cover: Src; listing: Listing; settings: Settings; width: number; fontsReady: boolean } & React.CanvasHTMLAttributes<HTMLCanvasElement>) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { w, h } = SIZES[settings.size];
  const height = Math.round((width * h) / w);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = width;
    c.height = height;
    renderClosing(c.getContext('2d')!, cover, { W: width, H: height, size: settings.size, listing, settings });
  }, [cover, listing, settings, width, height, fontsReady]);
  return <canvas ref={ref} {...rest} />;
}

export default function App() {
  const [listing, setListing] = useStored<Listing>('ls.apartemen', EMPTY_LISTING);
  const [settings, setSettings] = useStored<Settings>('ls.settings.v3', DEFAULT_SETTINGS);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<'data' | 'desain' | 'posting'>('data');
  const [captionDraft, setCaptionDraft] = useState<string | null>(null);
  const [buildings, setBuildings] = useState<Building[]>(() => loadBuildings());
  const [nameFocus, setNameFocus] = useState(false);
  const nameBlur = useRef<number>();
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteResult, setPasteResult] = useState<ParseResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [compact, setCompact] = useState(false);
  const [typing, setTyping] = useState(false);
  const stageEl = useRef<HTMLElement>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const stageCanvas = useRef<HTMLCanvasElement>(null);
  const stageRect = useRef<Rect | null>(null);
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);
  const shareable = useRef(canShareFiles());

  useEffect(() => {
    loadAllFonts().then(() => setFontsReady(true));
  }, []);

  // Tinggi stage dipakai sebagai scroll-padding supaya kolom yang sedang diisi tidak tertutup preview
  useEffect(() => {
    const el = stageEl.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--stage-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isTextField = (t: EventTarget) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;
  // Jeda sebelum keluar dari mode mengetik, supaya tombol tidak bergeser saat sedang diketuk
  const blurTimer = useRef<number>();
  const onFieldFocus = (e: React.FocusEvent) => {
    if (!isTextField(e.target)) return;
    window.clearTimeout(blurTimer.current);
    setTyping(true);
  };
  const onFieldBlur = (e: React.FocusEvent) => {
    if (!isTextField(e.target)) return;
    window.clearTimeout(blurTimer.current);
    blurTimer.current = window.setTimeout(() => setTyping(false), 350);
  };

  const hasClosing = settings.closing && photos.length > 0;
  const isClosing = selectedId === CLOSING && hasClosing;
  const total = slideCount(photos, settings);
  const selIndex = Math.max(0, photos.findIndex((p) => p.id === selectedId));
  const selected = isClosing ? undefined : (photos[selIndex] as Photo | undefined);
  const sample = selected ?? null;
  const { w: SW, h: SH } = SIZES[settings.size];

  const set = <K extends keyof Listing>(k: K, v: Listing[K]) => setListing((l) => ({ ...l, [k]: v }));
  const field = (k: keyof Listing) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value);
  const setS = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v }));

  function chooseUnit(u: string) {
    setListing((l) => {
      const unit = l.unit === u ? '' : u;
      const n = /^(\d)BR$/.exec(unit)?.[1];
      return { ...l, unit, kt: n && !l.kt ? n : l.kt };
    });
  }

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list).filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
    if (!files.length) return;
    setError(null);
    setBusy(`Memuat ${files.length} foto…`);
    const added: Photo[] = [];
    const failed: string[] = [];
    for (const f of files) {
      try {
        added.push(await loadPhoto(f, settings.autoEnhance));
      } catch (e) {
        failed.push((e as Error).message);
      }
    }
    setPhotos((p) => [...p, ...added]);
    if (!photos.length && added[0]) setSelectedId(added[0].id);
    if (failed.length) setError(failed.join(' '));
    setBusy(null);
  }

  function move(to: number) {
    setPhotos((p) => {
      if (to < 0 || to >= p.length) return p;
      const next = [...p];
      const [item] = next.splice(selIndex, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function updatePhoto(id: string, fn: (p: Photo) => Photo) {
    setPhotos((ps) => ps.map((x) => (x.id === id ? fn(x) : x)));
  }

  async function toggleEnhance(photo: Photo) {
    setBusy('Memperbaiki foto…');
    await new Promise((r) => setTimeout(r, 30)); // beri waktu UI menampilkan status
    updatePhoto(photo.id, (p) => setEnhanced(p, !p.enhanced));
    setBusy(null);
  }

  async function setEnhanceAll(on: boolean) {
    setS('autoEnhance', on);
    if (!photos.length) return;
    setBusy(on ? 'Memperbaiki semua foto…' : 'Mengembalikan foto asli…');
    await new Promise((r) => setTimeout(r, 30));
    setPhotos((ps) => ps.map((p) => setEnhanced(p, on)));
    setBusy(null);
  }

  function removeSelected() {
    if (isClosing) {
      setS('closing', false);
      setSelectedId(photos[photos.length - 1]?.id ?? null);
      return;
    }
    if (!selected) return;
    const next = photos.filter((p) => p.id !== selected.id);
    setPhotos(next);
    setSelectedId(next[Math.min(selIndex, next.length - 1)]?.id ?? null);
    setEditing(false);
  }

  // ----- Geser foto di stage -----
  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!editing || !selected) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, fx: selected.fx, fy: selected.fy };
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    const pr = stageRect.current;
    if (!d || !pr || !selected) return;
    const c = e.currentTarget;
    const k = c.getBoundingClientRect().width / c.width;
    const pw = pr.w * k;
    const ph = pr.h * k;
    const { w: sw, h: sh } = srcSize(selected.preview);
    const r = coverRect(sw, sh, pw, ph, 0.5, 0.5);
    const slackX = pw - r.w;
    const slackY = ph - r.h;
    const fx = slackX < -0.5 ? clamp(d.fx + (e.clientX - d.x) / slackX) : d.fx;
    const fy = slackY < -0.5 ? clamp(d.fy + (e.clientY - d.y) / slackY) : d.fy;
    const id = selected.id;
    setPhotos((p) => p.map((x) => (x.id === id ? { ...x, fx, fy } : x)));
  }
  const endDrag = () => {
    drag.current = null;
  };

  async function run(label: string, fn: () => Promise<void>) {
    setError(null);
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message || 'Terjadi kesalahan.');
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => saveBuildings(buildings), [buildings]);
  const remember = () => setBuildings((list) => rememberBuilding(list, listing));
  function pickBuilding(b: Building) {
    setListing((l) => ({ ...l, nama: b.nama, lokasi: b.lokasi || l.lokasi, label: b.label || l.label }));
    setNameFocus(false);
  }
  const suggestions = nameFocus ? suggestBuildings(buildings, listing.nama) : [];

  const downloadZip = () =>
    run('Membuat gambar…', async () => {
      remember();
      const files = await renderAll(photos, listing, settings);
      download(await zipFiles(files), `${slug(listing)}.zip`);
    });
  const share = () =>
    run('Menyiapkan…', async () => {
      remember();
      const files = await renderAll(photos, listing, settings);
      await navigator.share({ files, title: listing.nama || 'Listing' });
    });
  const downloadOne = () =>
    run('Membuat gambar…', async () => {
      if (isClosing) download(await closingToBlob(photos[0], listing, settings), fileName(listing, photos.length));
      else if (selected) download(await renderToBlob(selected, selIndex, total, listing, settings), fileName(listing, selIndex));
    });

  const autoCaption = buildCaption(listing, settings);
  const caption = captionDraft ?? autoCaption;
  async function copyCaption() {
    remember();
    try {
      await navigator.clipboard.writeText(caption);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = caption;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function reset() {
    if ((photos.length || listing.nama) && !confirm('Mulai listing baru? Foto dan data yang sekarang akan dihapus.')) return;
    if (listing.nama.trim()) remember();
    setPhotos([]);
    setCaptionDraft(null);
    setSelectedId(null);
    setEditing(false);
    setListing((l) => ({ ...EMPTY_LISTING, tipe: l.tipe }));
    setError(null);
  }

  const variants = listing.variants ?? [];
  const multi = multiUnits(listing);
  const setVariant = (i: number, patch: Partial<UnitVariant>) =>
    setListing((l) => ({ ...l, variants: (l.variants ?? []).map((v, j) => (j === i ? { ...v, ...patch } : v)) }));
  const addVariant = () =>
    setListing((l) => {
      const vs = l.variants ?? [];
      // Baris pertama diisi dari data unit yang sudah ada supaya tidak mengetik ulang
      const first = vs.length === 0 && (l.unit || l.luas || l.harga) ? [{ unit: l.unit, luas: l.luas, harga: l.harga }] : [];
      return { ...l, variants: [...vs, ...first, { unit: '', luas: '', harga: '' }] };
    });
  const removeVariant = (i: number) => setListing((l) => ({ ...l, variants: (l.variants ?? []).filter((_, j) => j !== i) }));
  const noteTokens = (listing.hargaNote ?? '').split(' · ').map((x) => x.trim()).filter(Boolean);
  const toggleNote = (n: string) =>
    set('hargaNote', (noteTokens.includes(n) ? noteTokens.filter((x) => x !== n) : [...noteTokens, n]).join(' · '));
  function applyPaste() {
    const r = parseNotes(pasteText, listing);
    const known = r.patch.nama ? findBuilding(buildings, r.patch.nama) : undefined;
    if (known && !r.patch.lokasi && known.lokasi) {
      r.patch.lokasi = known.lokasi;
      r.filled.splice(1, 0, `Lokasi: ${known.lokasi} (dari daftar apartemen)`);
    }
    setListing((l) => ({ ...l, ...r.patch }));
    setPasteResult(r);
  }

  const currentFont = resolveFont(settings);
  const wmPlace: WmPlace = settings.wmPos === 'pojok' ? 'otomatis' : settings.wmPos;
  const cur = listing.mataUang ?? 'IDR';
  const hargaPreview = formatHarga(listing.harga, settings.harga, cur);
  const sampleSrc = sample?.preview ?? placeholderPhoto();

  return (
    <div className={`app ${typing ? 'is-typing' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden>
            <svg viewBox="0 0 32 32">
              <path d="M9 25V9h9v16M18 14h5v11M7 25h18" />
            </svg>
          </span>
          <div>
            <h1>Listing Studio</h1>
            <p>Template posting apartemen</p>
          </div>
        </div>
        <div className="top-actions">
          <InstallButton />
          <button className="btn ghost sm" onClick={reset}>
            Listing baru
          </button>
        </div>
      </header>

      <main className="layout">
        {/* ================= STAGE (menempel di atas) ================= */}
        <section ref={stageEl} className={`stage ${compact ? 'compact' : ''}`}>
          <div className="stage-frame" style={{ '--ar': SH / SW } as React.CSSProperties}>
            {isClosing ? (
              <ClosingCanvas cover={photos[0].preview} listing={listing} settings={settings} width={720} fontsReady={fontsReady} />
            ) : (
              <SlideCanvas
                canvasRef={stageCanvas}
                rectRef={stageRect}
                src={sampleSrc}
                fx={sample?.fx ?? 0.5}
                fy={sample?.fy ?? 0.5}
                index={selected ? selIndex : 0}
                total={Math.max(1, total)}
                listing={listing}
                settings={settings}
                width={720}
                fontsReady={fontsReady}
                room={selected?.room}
                className={editing ? 'editing' : ''}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              />
            )}
            {!selected && !isClosing && (
              <button className="stage-empty" onClick={() => fileInput.current?.click()}>
                <strong>+ Upload foto</strong>
                <span>Contoh tampilan cover</span>
              </button>
            )}
            {editing && <span className="drag-hint">Geser foto</span>}
          </div>

          {isClosing && (
            <div className="tools">
              <span className="tag cover">Slide penutup · {total}/{total}</span>
              <button className="chip" onClick={() => setTab('posting')}>
                Edit kontak
              </button>
              <span className="spacer" />
              <button className="icon" title="Download slide ini" onClick={downloadOne}>
                ↓
              </button>
              <button className="icon danger" title="Hapus slide penutup" onClick={removeSelected}>
                ✕
              </button>
              <button className="icon only-mobile" title={compact ? 'Perbesar preview' : 'Perkecil preview'} onClick={() => setCompact((v) => !v)}>
                {compact ? '▾' : '▴'}
              </button>
            </div>
          )}

          {selected && (
            <div className="tools">
              <span className={`tag ${selIndex === 0 ? 'cover' : ''}`}>
                {selIndex === 0 ? 'Cover' : `Foto ${selIndex + 1}`} · {selIndex + 1}/{total}
              </span>
              <button className="icon" title="Geser ke kiri" disabled={selIndex === 0} onClick={() => move(selIndex - 1)}>
                ←
              </button>
              <button className="icon" title="Geser ke kanan" disabled={selIndex === photos.length - 1} onClick={() => move(selIndex + 1)}>
                →
              </button>
              {selIndex > 0 && (
                <button className="chip" onClick={() => move(0)}>
                  Jadikan cover
                </button>
              )}
              <button className={`chip ${editing ? 'on' : ''}`} onClick={() => setEditing((v) => !v)}>
                {editing ? 'Selesai' : 'Atur posisi'}
              </button>
              <button
                className={`chip ${selected.enhanced ? 'on' : ''}`}
                title="Cerahkan & ratakan warna foto"
                disabled={!!busy}
                onClick={() => toggleEnhance(selected)}
              >
                ✨ {selected.enhanced ? 'Diperbaiki' : 'Perbaiki'}
              </button>
              <span className="spacer" />
              <button className="icon" title="Download foto ini" onClick={downloadOne}>
                ↓
              </button>
              <button className="icon danger" title="Hapus foto ini" onClick={removeSelected}>
                ✕
              </button>
              <button className="icon only-mobile" title={compact ? 'Perbesar preview' : 'Perkecil preview'} onClick={() => setCompact((v) => !v)}>
                {compact ? '▾' : '▴'}
              </button>
            </div>
          )}

          {selected && selIndex > 0 && (
            <div className="rooms">
              <input
                className="room-input"
                value={selected.room}
                placeholder="Label ruangan…"
                onChange={(e) => updatePhoto(selected.id, (p) => ({ ...p, room: e.target.value }))}
              />
              {ROOMS.map((r) => (
                <button
                  key={r}
                  className={`chip ${selected.room === r ? 'on' : ''}`}
                  onClick={() => updatePhoto(selected.id, (p) => ({ ...p, room: p.room === r ? '' : r }))}
                >
                  {r}
                </button>
              ))}
            </div>
          )}

          <div className="strip">
            {photos.map((p, i) => (
              <button
                key={p.id}
                className={`thumb ${p.id === selected?.id ? 'on' : ''}`}
                style={{ aspectRatio: `${SW} / ${SH}` }}
                onClick={() => {
                  setSelectedId(p.id);
                  setEditing(false);
                }}
                title={i === 0 ? 'Cover' : `Foto ${i + 1}`}
              >
                <SlideCanvas
                  src={p.preview}
                  fx={p.fx}
                  fy={p.fy}
                  index={i}
                  total={total}
                  listing={listing}
                  settings={settings}
                  width={180}
                  fontsReady={fontsReady}
                  room={p.room}
                />
                <span>{i === 0 ? 'Cover' : i + 1}</span>
              </button>
            ))}
            {hasClosing && (
              <button
                className={`thumb ${isClosing ? 'on' : ''}`}
                style={{ aspectRatio: `${SW} / ${SH}` }}
                onClick={() => {
                  setSelectedId(CLOSING);
                  setEditing(false);
                }}
                title="Slide penutup"
              >
                <ClosingCanvas cover={photos[0].preview} listing={listing} settings={settings} width={180} fontsReady={fontsReady} />
                <span>Kontak</span>
              </button>
            )}
            <button className="thumb add" style={{ aspectRatio: `${SW} / ${SH}` }} onClick={() => fileInput.current?.click()}>
              +<small>Foto</small>
            </button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
          {error && <div className="alert">{error}</div>}
        </section>

        {/* ================= PANEL FORM ================= */}
        <section
          className="panel"
          onFocus={onFieldFocus}
          onBlur={onFieldBlur}
        >
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'data'} className={tab === 'data' ? 'on' : ''} onClick={() => setTab('data')}>
              Data unit
            </button>
            <button role="tab" aria-selected={tab === 'desain'} className={tab === 'desain' ? 'on' : ''} onClick={() => setTab('desain')}>
              Desain
            </button>
            <button role="tab" aria-selected={tab === 'posting'} className={tab === 'posting' ? 'on' : ''} onClick={() => setTab('posting')}>
              Posting
            </button>
          </div>

          {tab === 'data' ? (
            <div className="card">
              <button
                className="btn paste-btn"
                onClick={() => {
                  setPasteResult(null);
                  setPasteOpen(true);
                }}
              >
                📋 Tempel catatan → isi otomatis
              </button>
              <div className="field">
                <span className="label">Status</span>
                <div className="seg">
                  {['DIJUAL', 'DISEWAKAN'].map((t) => (
                    <button key={t} className={listing.tipe === t ? 'on' : ''} onClick={() => set('tipe', t)}>
                      {t === 'DIJUAL' ? 'Dijual' : 'Disewakan'}
                    </button>
                  ))}
                </div>
              </div>
              <label className="field">
                <span className="label">Nama apartemen / judul</span>
                <textarea
                  rows={2}
                  value={listing.nama}
                  onChange={(e) => {
                    set('nama', e.target.value);
                    setNameFocus(true);
                  }}
                  placeholder={buildings.length ? 'Ketik / pilih dari daftar…' : 'Taman Anggrek Residences'}
                  onFocus={() => {
                    window.clearTimeout(nameBlur.current);
                    setNameFocus(true);
                  }}
                  onBlur={() => {
                    nameBlur.current = window.setTimeout(() => setNameFocus(false), 200);
                  }}
                />
                {suggestions.length > 0 && (
                  <div className="suggest" role="listbox">
                    {suggestions.map((b) => (
                      <div key={b.nama} className="suggest-row">
                        <button
                          className="suggest-pick"
                          role="option"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => pickBuilding(b)}
                        >
                          <b>{b.nama}</b>
                          {b.lokasi && <small>{b.lokasi}</small>}
                        </button>
                        <button
                          className="icon suggest-del"
                          title="Hapus dari daftar"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setBuildings((list) => forgetBuilding(list, b.nama))}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </label>
              <label className="field">
                <span className="label">Lokasi</span>
                <input value={listing.lokasi} onChange={field('lokasi')} placeholder="Contoh: Kebayoran Lama - Jakarta Selatan" />
                {listing.lokasi.trim() && formatLocation(listing.lokasi) !== listing.lokasi.trim() && (
                  <span className="hint">Di caption: {formatLocation(listing.lokasi)}</span>
                )}
              </label>
              <div className="field">
                <span className="label">Tipe unit</span>
                {!multi && (
                <div className="chips">
                  {UNITS.map((u) => (
                    <button key={u} className={`chip ${listing.unit === u ? 'on' : ''}`} onClick={() => chooseUnit(u)}>
                      {u}
                    </button>
                  ))}
                  {(
                    [
                      ['art', '+1 kamar ART', "Tambah kamar ART (maid's room)"],
                      ['study', '+1 study room', 'Tambah ruang kerja (study room)'],
                    ] as const
                  ).map(([t, l, title]) => {
                    const on = listing.plus1 && (listing.plus1Type ?? 'art') === t;
                    return (
                      <button
                        key={t}
                        className={`chip ${on ? 'on' : ''}`}
                        disabled={listing.unit === 'Studio'}
                        title={title}
                        onClick={() => setListing((l) => ({ ...l, plus1: !on, plus1Type: t }))}
                      >
                        {l}
                      </button>
                    );
                  })}
                </div>
                )}
                {!multi && listing.plus1 && unitText(listing) && <span className="hint">Tampil sebagai: {unitText(listing)}</span>}
                {variants.length > 0 && (
                  <div className="variants">
                    <div className="variant head">
                      <span>Tipe</span>
                      <span>+1</span>
                      <span>Luas m²</span>
                      <span>Harga ({cur})</span>
                      <span />
                    </div>
                    {variants.map((v, i) => (
                      <div className="variant" key={i}>
                        <input value={v.unit} placeholder="2BR" onChange={(e) => setVariant(i, { unit: e.target.value })} />
                        <select
                          value={v.plus1 ?? ''}
                          title="+1 kamar ART / study room"
                          onChange={(e) => setVariant(i, { plus1: e.target.value as UnitVariant['plus1'] })}
                        >
                          <option value="">–</option>
                          <option value="art">+1 ART</option>
                          <option value="study">+1 Study</option>
                        </select>
                        <input inputMode="decimal" value={v.luas} placeholder="127" onChange={(e) => setVariant(i, { luas: e.target.value })} />
                        <input inputMode="decimal" value={v.harga} placeholder={cur === 'USD' ? '1850' : '9500000000'} onChange={(e) => setVariant(i, { harga: e.target.value })} />
                        <button className="icon danger" title="Hapus tipe ini" onClick={() => removeVariant(i)}>
                          ✕
                        </button>
                      </div>
                    ))}
                    {multi && (
                      <span className="hint">
                        Di cover: {[...new Set(multi.map(variantUnitText).filter(Boolean))].join(' & ')}
                        {areaRange(multi) ? ` · ${areaRange(multi)}` : ''}
                        {minPriceRaw(multi, cur) ? ` · From ${formatHarga(minPriceRaw(multi, cur), settings.harga, cur)}` : ''}
                      </span>
                    )}
                  </div>
                )}
                <button className="chip add-variant" onClick={addVariant}>
                  + {variants.length ? 'Tambah tipe unit' : 'Beberapa tipe unit (mis. 2BR & 3BR)'}
                </button>
              </div>
              <label className="field">
                <span className="label">Label di atas judul</span>
                <input value={listing.label} onChange={field('label')} placeholder={`${autoLabel(listing)} (otomatis)`} />
              </label>
              <div className="grid2">
                {!multi && (
                  <label className="field">
                    <span className="label">Luas unit (m²)</span>
                    <input inputMode="decimal" value={listing.luas} onChange={field('luas')} placeholder="45" />
                  </label>
                )}
                <label className="field">
                  <span className="label">Lantai</span>
                  <input value={listing.lantai} onChange={field('lantai')} placeholder="23" />
                </label>
                <label className="field">
                  <span className="label">Kamar tidur</span>
                  <input inputMode="numeric" value={listing.kt} onChange={field('kt')} placeholder="2" />
                </label>
                <label className="field">
                  <span className="label">Kamar mandi</span>
                  <input inputMode="numeric" value={listing.km} onChange={field('km')} placeholder="1" />
                </label>
              </div>
              <label className="field">
                <span className="label">View</span>
                <input value={listing.view} onChange={field('view')} placeholder="City view" />
              </label>
              <div className="field">
                <span className="label">Furnished</span>
                <div className="chips">
                  {FURNISH.map((u) => (
                    <button key={u} className={`chip ${listing.furnish === u ? 'on' : ''}`} onClick={() => set('furnish', listing.furnish === u ? '' : u)}>
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <label className="field">
                <span className="label">Fasilitas lain (untuk caption)</span>
                <input value={listing.fitur} onChange={field('fitur')} placeholder="private lift, a balcony, service area" />
              </label>
              <div className="field">
                <span className="label">Mata uang</span>
                <div className="seg">
                  {(['IDR', 'USD'] as const).map((c) => (
                    <button key={c} className={cur === c ? 'on' : ''} onClick={() => set('mataUang', c)}>
                      {c === 'IDR' ? 'IDR · Rupiah' : 'USD · Dollar'}
                    </button>
                  ))}
                </div>
              </div>
              {!multi && (
              <label className="field">
                <span className="label">Harga ({cur})</span>
                <input
                  inputMode="decimal"
                  value={listing.harga}
                  onChange={field('harga')}
                  placeholder={cur === 'USD' ? '850000 atau 850k / 1.2m' : '13500000000'}
                />
                {hargaPreview && (
                  <span className="hint">
                    Tampil sebagai: {hargaPreview}
                    {priceSuffix(listing) ? ` ${priceSuffix(listing)}` : ''}
                  </span>
                )}
              </label>
              )}
              <div className="field">
                <span className="label">Keterangan harga</span>
                <input value={listing.hargaNote} onChange={field('hargaNote')} placeholder="mis. Negotiable · Excl. VAT" />
                <div className="chips">
                  {PRICE_NOTES.map((n) => (
                    <button key={n} className={`chip ${noteTokens.includes(n) ? 'on' : ''}`} onClick={() => toggleNote(n)}>
                      {n}
                    </button>
                  ))}
                  <button className={`chip ${!listing.hargaNote ? 'on' : ''}`} onClick={() => set('hargaNote', '')}>
                    Tanpa
                  </button>
                </div>
              </div>
              {listing.tipe === 'DISEWAKAN' && (
                <div className="field">
                  <span className="label">Periode sewa</span>
                  <div className="chips">
                    {PERIODS.map((p) => (
                      <button key={p} className={`chip ${periodText(listing.per) === p ? 'on' : ''}`} onClick={() => set('per', p)}>
                        {p}
                      </button>
                    ))}
                    <button className={`chip ${!periodText(listing.per) ? 'on' : ''}`} onClick={() => set('per', '')}>
                      Tanpa
                    </button>
                  </div>
                </div>
              )}
              <label className="field">
                <span className="label">Info tambahan (untuk caption)</span>
                <textarea
                  rows={4}
                  value={listing.infoTambahan}
                  onChange={field('infoTambahan')}
                  placeholder={'Satu info per baris, mis.\nCar park: 1 lot\nAdditional car park: Rp 1,000,000 / month\nBuilding management: Tokyu Land'}
                />
                <span className="hint">Setiap baris tampil sebagai ▪️ di caption.</span>
              </label>
              <label className="field private">
                <span className="label">🔒 Catatan pribadi</span>
                <textarea
                  rows={4}
                  value={listing.catatan}
                  onChange={field('catatan')}
                  placeholder="Info internal: unit tersisa, posisi tower, kontak owner, dll."
                />
                <span className="hint">Hanya untuk kamu. Tidak pernah ikut ke gambar maupun caption.</span>
              </label>
              <p className="hint">Kolom yang kosong tidak ditampilkan di cover.</p>
            </div>
          ) : tab === 'desain' ? (
            <div className="card">
              <div className="field">
                <span className="label">Template</span>
                <div className="tpl-grid">
                  {TEMPLATE_LIST.map((t) => (
                    <button
                      key={t.id}
                      className={`tpl ${settings.template === t.id ? 'on' : ''}`}
                      onClick={() => setS('template', t.id)}
                    >
                      <SlideCanvas
                        src={sampleSrc}
                        fx={sample?.fx ?? 0.5}
                        fy={sample?.fy ?? 0.5}
                        index={0}
                        total={1}
                        listing={listing}
                        settings={{ ...settings, template: t.id }}
                        width={320}
                        fontsReady={fontsReady}
                        style={{ aspectRatio: `${SW} / ${SH}` }}
                      />
                      <span>
                        <b>{t.name}</b>
                        <small>{t.hint}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="label">Font</span>
                <div className="font-grid">
                  <button className={`font ${settings.font === 'auto' ? 'on' : ''}`} onClick={() => setS('font', 'auto')}>
                    <b style={{ fontFamily: FONTS[currentFont].display, fontWeight: FONTS[currentFont].dWeight }}>Aa</b>
                    <span>
                      Ikut template
                      <small>{FONTS[resolveFont({ ...settings, font: 'auto' })].name}</small>
                    </span>
                  </button>
                  {(Object.keys(FONTS) as FontKey[]).map((k) => (
                    <button key={k} className={`font ${settings.font === k ? 'on' : ''}`} onClick={() => setS('font', k)}>
                      <b style={{ fontFamily: FONTS[k].display, fontWeight: FONTS[k].dWeight }}>Aa</b>
                      <span>
                        {FONTS[k].name}
                        <small>{FONTS[k].hint}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="label">Ukuran</span>
                <div className="seg">
                  {(Object.keys(SIZES) as SizeKey[]).map((k) => (
                    <button key={k} className={settings.size === k ? 'on' : ''} onClick={() => setS('size', k)}>
                      <b>{k}</b>
                      <small>{SIZES[k].hint}</small>
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="label">Format harga</span>
                <div className="seg">
                  {(
                    [
                      ['lengkap', cur === 'USD' ? 'USD 850,000' : 'IDR 13,500,000,000'],
                      ['singkat', cur === 'USD' ? '$850K' : 'Rp 13,5 M'],
                    ] as const
                  ).map(([v, l]) => (
                    <button key={v} className={settings.harga === v ? 'on' : ''} onClick={() => setS('harga', v)}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <label className="field">
                <span className="label">Watermark</span>
                <input value={settings.watermark} onChange={(e) => setS('watermark', e.target.value)} placeholder="@live_property" />
              </label>
              <div className="field">
                <span className="label">Posisi watermark</span>
                <div className="pos-grid">
                  {WM_PLACES.map(([v, icon, l]) => (
                    <button key={v} className={wmPlace === v ? 'on' : ''} onClick={() => setS('wmPos', v)} title={l}>
                      <span className="pos-icon">{icon}</span>
                      <small>{l}</small>
                    </button>
                  ))}
                </div>
                <span className="hint">
                  {wmPlace === 'kanan-atas'
                    ? 'Catatan: di carousel Instagram, kanan atas bisa tertutup penanda “1/10”.'
                    : wmPlace === 'pola'
                      ? 'Watermark tipis diagonal berulang di seluruh foto, supaya foto sulit dipakai orang lain.'
                      : 'Kalau posisi ini menabrak teks di cover, watermark di slide itu otomatis dipindah ke posisi aman.'}
                </span>
              </div>
              <div className="field">
                <span className="label">Gaya watermark</span>
                <div className="seg">
                  <button className={settings.wmCaps ? 'on' : ''} onClick={() => setS('wmCaps', true)}>
                    <b style={{ letterSpacing: '2px', fontSize: '11px' }}>KAPITAL KECIL</b>
                    <small>seperti tulisan lokasi</small>
                  </button>
                  <button className={!settings.wmCaps ? 'on' : ''} onClick={() => setS('wmCaps', false)}>
                    <b>@normal</b>
                    <small>huruf biasa</small>
                  </button>
                </div>
              </div>
              <div className="field">
                <span className="label">Ukuran watermark</span>
                <div className="seg">
                  {(
                    [
                      ['kecil', 'Kecil'],
                      ['sedang', 'Sedang'],
                      ['besar', 'Besar'],
                    ] as const
                  ).map(([v, l]) => (
                    <button key={v} className={settings.wmSize === v ? 'on' : ''} onClick={() => setS('wmSize', v)}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="label">Font watermark</span>
                <div className="wm-grid">
                  <button className={`wm-font ${settings.wmFont === 'auto' ? 'on' : ''}`} onClick={() => setS('wmFont', 'auto')}>
                    <span style={{ fontFamily: FONTS[currentFont].body, fontWeight: settings.wmCaps ? 500 : 600, letterSpacing: settings.wmCaps ? '2.5px' : undefined, fontSize: settings.wmCaps ? '12px' : undefined }}>
                      {settings.wmCaps ? (settings.watermark || '@live_property').toUpperCase() : settings.watermark || '@live_property'}
                    </span>
                    <small>Ikut template</small>
                  </button>
                  {(Object.keys(WM_FONTS) as WmFontKey[]).map((k) => {
                    const f = WM_FONTS[k].face;
                    return (
                      <button key={k} className={`wm-font ${settings.wmFont === k ? 'on' : ''}`} onClick={() => setS('wmFont', k)}>
                        <span
                          style={{
                            fontFamily: f.family,
                            fontWeight: settings.wmCaps && !f.script ? Math.min(f.weight, 500) : f.weight,
                            fontStyle: f.style,
                            fontSize: `${(settings.wmCaps && !f.script ? 11.5 : 15) * f.scale}px`,
                            letterSpacing: `${(settings.wmCaps && !f.script ? 5 : f.track) * 0.5}px`,
                          }}
                        >
                          {settings.wmCaps && !f.script ? (settings.watermark || '@live_property').toUpperCase() : settings.watermark || '@live_property'}
                        </span>
                        <small>{WM_FONTS[k].name}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="field">
                <span className="label">Perbaiki foto otomatis</span>
                <div className="seg">
                  <button className={settings.autoEnhance ? 'on' : ''} disabled={!!busy} onClick={() => setEnhanceAll(true)}>
                    ✨ Semua foto
                  </button>
                  <button className={!settings.autoEnhance ? 'on' : ''} disabled={!!busy} onClick={() => setEnhanceAll(false)}>
                    Foto asli
                  </button>
                </div>
                <span className="hint">Mencerahkan foto gelap, meratakan kontras, dan menghangatkan warna. Bisa juga per foto lewat tombol ✨.</span>
              </div>
            </div>
          ) : (
            <div className="card">
              <h3 className="sec">Kontak agen</h3>
              <label className="field">
                <span className="label">Nama agen</span>
                <input value={settings.agentName} onChange={(e) => setS('agentName', e.target.value)} placeholder="Nama kamu" />
              </label>
              <label className="field">
                <span className="label">Nomor WhatsApp</span>
                <input inputMode="tel" value={settings.waNumber} onChange={(e) => setS('waNumber', e.target.value)} placeholder="0812 3456 7890" />
              </label>

              <h3 className="sec">Slide penutup</h3>
              <div className="field">
                <div className="seg">
                  <button className={settings.closing ? 'on' : ''} onClick={() => setS('closing', true)}>
                    Tampilkan
                  </button>
                  <button className={!settings.closing ? 'on' : ''} onClick={() => setS('closing', false)}>
                    Tidak
                  </button>
                </div>
                <span className="hint">Slide terakhir berisi ajakan, nama agen, nomor WhatsApp, dan QR code yang langsung membuka chat WA.</span>
              </div>
              {settings.closing && (
                <label className="field">
                  <span className="label">Teks ajakan</span>
                  <input value={settings.closingText} onChange={(e) => setS('closingText', e.target.value)} placeholder="For Viewing & Inquiry" />
                </label>
              )}

              <h3 className="sec">Caption Instagram</h3>
              <div className="field">
                <span className="label">Bahasa</span>
                <div className="seg">
                  {(
                    [
                      ['en', 'English'],
                      ['id', 'Indonesia'],
                    ] as const
                  ).map(([v, l]) => (
                    <button key={v} className={settings.captionLang === v ? 'on' : ''} onClick={() => setS('captionLang', v)}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <label className="field">
                <span className="label">Hashtag tambahan</span>
                <input value={settings.hashtags} onChange={(e) => setS('hashtags', e.target.value)} placeholder="#luxuryliving #senopati" />
              </label>
              <div className="field">
                <span className="label">Harga di caption</span>
                <div className="seg">
                  <button className={!settings.captionPrice ? 'on' : ''} onClick={() => setS('captionPrice', false)}>
                    Tidak
                  </button>
                  <button className={settings.captionPrice ? 'on' : ''} onClick={() => setS('captionPrice', true)}>
                    Tampilkan
                  </button>
                </div>
              </div>
              <label className="field">
                <span className="label">
                  Caption {captionDraft !== null && <em className="edited">(sudah diedit)</em>}
                </span>
                <textarea className="caption" rows={14} value={caption} onChange={(e) => setCaptionDraft(e.target.value)} />
              </label>
              <div className="caption-actions">
                <button className="btn primary" onClick={copyCaption}>
                  {copied ? 'Tersalin ✓' : 'Salin caption'}
                </button>
                {captionDraft !== null && (
                  <button className="btn ghost" onClick={() => setCaptionDraft(null)}>
                    Buat ulang dari data
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      {pasteOpen && (
        <div className="modal" role="dialog" aria-modal="true" onClick={() => setPasteOpen(false)}>
          <div className="modal-card paste-card" onClick={(e) => e.stopPropagation()}>
            <h3>Tempel catatan</h3>
            {!pasteResult ? (
              <>
                <p>Tempel catatan listing (dari WhatsApp / Notes). App akan mencoba mengisi kolom secara otomatis.</p>
                <textarea
                  rows={10}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={'Lamaison Barito\nLantai 8 - lantai 12\n2BR - 127 sqm - 1850 / month excl vat\n3BR - 169 sqm - 2100 / month excl vat\nLot car park - 1 lot'}
                />
                <div className="caption-actions">
                  <button className="btn primary" disabled={!pasteText.trim()} onClick={applyPaste}>
                    Isi otomatis
                  </button>
                  <button className="btn ghost" onClick={() => setPasteOpen(false)}>
                    Batal
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>Kolom yang terisi. Tolong dicek lagi di tab Data unit:</p>
                <ul className="filled">
                  {pasteResult.filled.map((f) => (
                    <li key={f}>✓ {f}</li>
                  ))}
                  {!pasteResult.filled.length && <li>Tidak ada yang dikenali.</li>}
                </ul>
                {pasteResult.privateLines.length > 0 && (
                  <>
                    <p>🔒 Dipindah ke <b>Catatan pribadi</b> (tidak ikut posting):</p>
                    <ul className="filled muted">
                      {pasteResult.privateLines.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  </>
                )}
                <button className="btn primary" onClick={() => setPasteOpen(false)}>
                  Selesai
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <footer className="actionbar">
        <span className="status">{busy ?? (photos.length ? `${photos.length} gambar · ${settings.size}` : 'Belum ada foto')}</span>
        <div className="actions">
          {shareable.current && (
            <button className="btn ghost" disabled={!!busy || !photos.length} onClick={share}>
              Bagikan
            </button>
          )}
          <button className="btn primary" disabled={!!busy || !photos.length} onClick={downloadZip}>
            {busy ?? 'Download semua (.zip)'}
          </button>
        </div>
      </footer>
    </div>
  );
}
