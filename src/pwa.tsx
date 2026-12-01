import { useEffect, useState } from 'react';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Daftarkan service worker supaya app bisa dipakai offline. */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline tidak tersedia, app tetap jalan */
    });
  });
}

/** Tombol "Pasang app" (Android: dialog pasang; iPhone: petunjuk Tambah ke Layar Utama). */
export function InstallButton() {
  const [, force] = useState(0);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  if (isStandalone()) return null;
  if (!deferred && !isIOS()) return null;

  async function install() {
    if (deferred) {
      await deferred.prompt();
      deferred = null;
      force((n) => n + 1);
    } else setHelp(true);
  }

  return (
    <>
      <button className="btn sm" onClick={install}>
        Pasang app
      </button>
      {help && (
        <div className="modal" role="dialog" aria-modal="true" onClick={() => setHelp(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Pasang di iPhone</h3>
            <ol>
              <li>
                Buka halaman ini di <b>Safari</b>.
              </li>
              <li>
                Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).
              </li>
              <li>
                Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.
              </li>
            </ol>
            <p>Setelah terpasang, app bisa dibuka dari layar utama dan tetap jalan tanpa internet.</p>
            <button className="btn primary" onClick={() => setHelp(false)}>
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
