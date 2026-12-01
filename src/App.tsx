import { useEffect, useRef, useState } from 'react';
import { coverRect, loadFonts, renderSlide, SIZES, srcSize } from './render';
import { canShareFiles, download, fileName, loadPhoto, renderAll, renderToBlob, slug, zipFiles } from './photos';
import {
  DEFAULT_SETTINGS,
  EMPTY_LISTING,
  type Listing,
  type Photo,
  type Settings,
  type SizeKey,
} from './types';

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

export default function App() {
  const [listing, setListing] = useStored<Listing>('ls.listing', EMPTY_LISTING);
  const [settings, setSettings] = useStored<Settings>('ls.settings', DEFAULT_SETTINGS);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [fontsReady, setFontsReady] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const shareable = useRef(canShareFiles());

  useEffect(() => {
    loadFonts().then(() => setFontsReady(true));
  }, []);

  const setField = (k: keyof Listing) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setListing((l) => ({ ...l, [k]: e.target.value }));

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list).filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
    if (!files.length) return;
    setError(null);
    setBusy(`Memuat ${files.length} foto…`);
    const added: Photo[] = [];
    const failed: string[] = [];
    for (const f of files) {
      try {
        added.push(await loadPhoto(f));
      } catch (e) {
        failed.push((e as Error).message);
      }
    }
    setPhotos((p) => [...p, ...added]);
    if (failed.length) setError(failed.join(' '));
    setBusy(null);
  }

  function move(index: number, to: number) {
    setPhotos((p) => {
      if (to < 0 || to >= p.length) return p;
      const next = [...p];
      const [item] = next.splice(index, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function remove(id: string) {
    setPhotos((p) => {
      const target = p.find((x) => x.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return p.filter((x) => x.id !== id);
    });
  }

  function setFocus(id: string, fx: number, fy: number) {
    setPhotos((p) => p.map((x) => (x.id === id ? { ...x, fx, fy } : x)));
  }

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

  const downloadZip = () =>
    run('Membuat gambar…', async () => {
      const files = await renderAll(photos, listing, settings);
      download(await zipFiles(files), `${slug(listing)}.zip`);
    });

  const share = () =>
    run('Menyiapkan…', async () => {
      const files = await renderAll(photos, listing, settings);
      await navigator.share({ files, title: listing.judul || 'Listing' });
    });

  const downloadOne = (photo: Photo, index: number) =>
    run('Membuat gambar…', async () => {
      download(await renderToBlob(photo, index, listing, settings), fileName(listing, index));
    });

  function reset() {
    if (photos.length && !confirm('Mulai listing baru? Foto dan data yang sekarang akan dihapus.')) return;
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setListing((l) => ({ ...EMPTY_LISTING, tipe: l.tipe }));
    setError(null);
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden>
            <svg viewBox="0 0 32 32">
              <path d="M8 16 16 9l8 7v8H8z" />
            </svg>
          </span>
          <div>
            <h1>Listing Studio</h1>
            <p>Template posting listing properti</p>
          </div>
        </div>
        <button className="btn ghost" onClick={reset}>
          Listing baru
        </button>
      </header>

      <main className="layout">
        <aside className="panel">
          <section>
            <h2>Data listing</h2>
            <div className="field">
              <span className="label">Tipe</span>
              <div className="seg">
                {['DIJUAL', 'DISEWAKAN'].map((t) => (
                  <button
                    key={t}
                    className={listing.tipe === t ? 'on' : ''}
                    onClick={() => setListing((l) => ({ ...l, tipe: t }))}
                  >
                    {t === 'DIJUAL' ? 'Dijual' : 'Disewakan'}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span className="label">Nama / judul listing</span>
              <textarea
                rows={2}
                value={listing.judul}
                onChange={setField('judul')}
                placeholder="Rumah Modern Minimalis Siap Huni"
              />
            </label>
            <label className="field">
              <span className="label">Lokasi</span>
              <input value={listing.lokasi} onChange={setField('lokasi')} placeholder="BSD City, Tangerang" />
            </label>
            <div className="grid2">
              <label className="field">
                <span className="label">Luas tanah (m²)</span>
                <input inputMode="decimal" value={listing.lt} onChange={setField('lt')} placeholder="120" />
              </label>
              <label className="field">
                <span className="label">Luas bangunan (m²)</span>
                <input inputMode="decimal" value={listing.lb} onChange={setField('lb')} placeholder="90" />
              </label>
              <label className="field">
                <span className="label">Kamar tidur</span>
                <input inputMode="numeric" value={listing.kt} onChange={setField('kt')} placeholder="3" />
              </label>
              <label className="field">
                <span className="label">Kamar mandi</span>
                <input inputMode="numeric" value={listing.km} onChange={setField('km')} placeholder="2" />
              </label>
            </div>
            <p className="hint">Kolom yang kosong tidak ditampilkan di cover.</p>
          </section>

          <section>
            <h2>Format</h2>
            <div className="field">
              <span className="label">Ukuran</span>
              <div className="seg">
                {(Object.keys(SIZES) as SizeKey[]).map((k) => (
                  <button
                    key={k}
                    className={settings.size === k ? 'on' : ''}
                    onClick={() => setSettings((s) => ({ ...s, size: k }))}
                  >
                    <b>{k}</b>
                    <small>{SIZES[k].hint}</small>
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span className="label">Watermark</span>
              <input
                value={settings.watermark}
                onChange={(e) => setSettings((s) => ({ ...s, watermark: e.target.value }))}
                placeholder="@live_property"
              />
            </label>
            <div className="field">
              <span className="label">Posisi watermark</span>
              <div className="seg">
                {(['pojok', 'tengah'] as const).map((p) => (
                  <button
                    key={p}
                    className={settings.wmPos === p ? 'on' : ''}
                    onClick={() => setSettings((s) => ({ ...s, wmPos: p }))}
                  >
                    {p === 'pojok' ? 'Pojok' : 'Tengah'}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </aside>

        <section
          className={`photos ${dragOver ? 'drag' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            addFiles(e.dataTransfer.files);
          }}
        >
          <div className="photos-head">
            <div>
              <h2>Foto ({photos.length})</h2>
              <p className="hint">Foto pertama otomatis jadi cover. Tekan “Atur posisi” lalu geser foto untuk mengatur bagian yang tampil.</p>
            </div>
            <button className="btn" onClick={() => fileInput.current?.click()}>
              + Tambah foto
            </button>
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
          </div>

          {error && <div className="alert">{error}</div>}

          {photos.length === 0 ? (
            <button className="empty" onClick={() => fileInput.current?.click()}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M4 16l4.5-4.5a2 2 0 0 1 2.8 0L16 16m-2-2 1.5-1.5a2 2 0 0 1 2.8 0L20 14M14 8h.01M6 20h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z" />
              </svg>
              <strong>Upload foto listing</strong>
              <span>Pilih beberapa foto sekaligus atau tarik ke sini</span>
            </button>
          ) : (
            <div className="grid">
              {photos.map((p, i) => (
                <PhotoCard
                  key={p.id}
                  photo={p}
                  index={i}
                  total={photos.length}
                  listing={listing}
                  settings={settings}
                  fontsReady={fontsReady}
                  onMove={move}
                  onRemove={remove}
                  onFocus={setFocus}
                  onDownload={downloadOne}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {photos.length > 0 && (
        <footer className="actionbar">
          <span className="status">{busy ?? `${photos.length} gambar · ${settings.size}`}</span>
          <div className="actions">
            {shareable.current && (
              <button className="btn ghost" disabled={!!busy} onClick={share}>
                Bagikan
              </button>
            )}
            <button className="btn primary" disabled={!!busy} onClick={downloadZip}>
              Download semua (.zip)
            </button>
          </div>
        </footer>
      )}
      {busy && photos.length === 0 && <div className="toast">{busy}</div>}
    </div>
  );
}

interface CardProps {
  photo: Photo;
  index: number;
  total: number;
  listing: Listing;
  settings: Settings;
  fontsReady: boolean;
  onMove: (index: number, to: number) => void;
  onRemove: (id: string) => void;
  onFocus: (id: string, fx: number, fy: number) => void;
  onDownload: (photo: Photo, index: number) => void;
}

const PREVIEW_W = 540;

function PhotoCard({ photo, index, total, listing, settings, fontsReady, onMove, onRemove, onFocus, onDownload }: CardProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);
  const [editing, setEditing] = useState(false);
  const { w, h } = SIZES[settings.size];
  const PH = Math.round((h * PREVIEW_W) / w);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    c.width = PREVIEW_W;
    c.height = PH;
    renderSlide(c.getContext('2d')!, photo.preview, {
      W: PREVIEW_W,
      H: PH,
      size: settings.size,
      isCover: index === 0,
      listing,
      settings,
      fx: photo.fx,
      fy: photo.fy,
    });
  }, [photo.preview, photo.fx, photo.fy, index, listing, settings, fontsReady, PH]);

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!editing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, fx: photo.fx, fy: photo.fy };
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    if (!d) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const { w: sw, h: sh } = srcSize(photo.preview);
    const r = coverRect(sw, sh, rect.width, rect.height, 0.5, 0.5);
    const slackX = rect.width - r.w; // <= 0
    const slackY = rect.height - r.h;
    const fx = slackX < -0.5 ? clamp(d.fx + (e.clientX - d.x) / slackX) : d.fx;
    const fy = slackY < -0.5 ? clamp(d.fy + (e.clientY - d.y) / slackY) : d.fy;
    onFocus(photo.id, fx, fy);
  }

  const endDrag = () => {
    drag.current = null;
  };

  return (
    <figure className={`card ${editing ? 'editing' : ''}`}>
      <div className="frame" style={{ aspectRatio: `${w} / ${h}` }}>
        <canvas
          ref={canvas}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        {editing && <span className="drag-hint">Geser foto</span>}
      </div>
      <figcaption>
        <div className="row">
          <span className={`tag ${index === 0 ? 'cover' : ''}`}>{index === 0 ? 'Cover' : `Foto ${index + 1}`}</span>
          <span className="spacer" />
          <button className="icon" title="Download foto ini" onClick={() => onDownload(photo, index)}>
            ↓
          </button>
          <button className="icon danger" title="Hapus" onClick={() => onRemove(photo.id)}>
            ✕
          </button>
        </div>
        <div className="row">
        <button className="icon" title="Geser ke kiri" disabled={index === 0} onClick={() => onMove(index, index - 1)}>
          ←
        </button>
        <button className="icon" title="Geser ke kanan" disabled={index === total - 1} onClick={() => onMove(index, index + 1)}>
          →
        </button>
        {index !== 0 && (
          <button className="chip" onClick={() => onMove(index, 0)}>
            Jadikan cover
          </button>
        )}
        <button className={`chip ${editing ? 'on' : ''}`} onClick={() => setEditing((v) => !v)}>
          {editing ? 'Selesai' : 'Atur posisi'}
        </button>
        </div>
      </figcaption>
    </figure>
  );
}
