import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Columns2,
  Copy,
  Download,
  Maximize2,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  copyEditedHtml,
  DOWNLOAD_FILENAME,
  downloadEditedHtml,
  EDITED_HTML_PREVIEW_URL,
} from '../utils/downloadEditedHtml';

interface VibeOption {
  id: string;
  label: string;
  swatchClass: string;
}

const VIBE_OPTIONS: VibeOption[] = [
  {
    id: 'periwinkle',
    label: 'Periwinkle',
    swatchClass: 'bg-gradient-to-r from-[#CFE0FF] via-[#DED5FF] to-[#EED8FA]',
  },
  {
    id: 'skypink',
    label: 'Sky Pink',
    swatchClass: 'bg-gradient-to-r from-[#CCFBFF] via-[#DFC8E8] to-[#EF96C5]',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    swatchClass: 'bg-gradient-to-r from-[#F7C5B8] via-[#F1BDD0] to-[#E3BDE5]',
  },
  {
    id: 'matcha',
    label: 'Matcha',
    swatchClass: 'bg-gradient-to-r from-[#C6EFE0] via-[#D4F0D3] to-[#E9F2CE]',
  },
  {
    id: 'peach',
    label: 'Peach',
    swatchClass: 'bg-gradient-to-r from-[#FAD8C8] via-[#F7D2E0] to-[#E4D4F7]',
  },
  {
    id: 'cotton',
    label: 'Cotton',
    swatchClass: 'bg-gradient-to-r from-[#C7E5FA] via-[#D5DCF8] to-[#F3D1E8]',
  },
  {
    id: 'berry',
    label: 'Berry',
    swatchClass: 'bg-gradient-to-r from-[#F5D2E3] via-[#E6D4F6] to-[#F5E3D4]',
  },
  {
    id: 'limeberry',
    label: 'Lime Berry',
    swatchClass: 'bg-gradient-to-r from-[#DAFEA4] via-[#ECC2C0] to-[#F496C9]',
  },
  {
    id: 'aura',
    label: 'Aura',
    swatchClass: 'bg-gradient-to-r from-[#D8D6FF] via-[#E8D2FA] to-[#F9D6EB]',
  },
];

type WorkbenchView = 'dark' | 'light' | 'split';

function syncIframeAppearance(
  iframe: HTMLIFrameElement | null,
  theme: 'light' | 'dark',
  vibeId: string
) {
  try {
    const doc = iframe?.contentDocument;
    if (!doc) return;
    doc.documentElement.setAttribute('data-theme', theme);
    if (vibeId === 'aura') {
      doc.documentElement.removeAttribute('data-vibe');
    } else {
      doc.documentElement.setAttribute('data-vibe', vibeId);
    }
    const themeBtn = doc.getElementById('themeBtn');
    if (themeBtn) {
      themeBtn.textContent = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
    }
    const vibeBtn = doc.getElementById('vibeBtn');
    const found = VIBE_OPTIONS.find((v) => v.id === vibeId);
    if (vibeBtn && found) {
      const emojiMap: Record<string, string> = {
        periwinkle: '☁️',
        skypink: '🍧',
        sunset: '🌅',
        matcha: '🍵',
        peach: '🍑',
        cotton: '🫧',
        berry: '🍓',
        limeberry: '🍋',
        aura: '✨',
      };
      vibeBtn.textContent = `${emojiMap[vibeId] ?? '✨'} ${found.label}`;
    }
  } catch {
    // Ignore unready iframe access
  }
}

export function EditedHtmlWorkbench() {
  const [viewMode, setViewMode] = useState<WorkbenchView>('dark');
  const [activeVibe, setActiveVibe] = useState<string>('periwinkle');
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [downloadFeedback, setDownloadFeedback] = useState<string>('');
  const [copyFeedback, setCopyFeedback] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const singleIframeRef = useRef<HTMLIFrameElement | null>(null);
  const lightIframeRef = useRef<HTMLIFrameElement | null>(null);
  const darkIframeRef = useRef<HTMLIFrameElement | null>(null);

  const getActiveIframe = () =>
    singleIframeRef.current ?? darkIframeRef.current ?? lightIframeRef.current;

  const applyAll = useCallback((vibe: string, mode: WorkbenchView) => {
    if (mode === 'split') {
      syncIframeAppearance(lightIframeRef.current, 'light', vibe);
      syncIframeAppearance(darkIframeRef.current, 'dark', vibe);
    } else {
      syncIframeAppearance(singleIframeRef.current, mode, vibe);
    }
  }, []);

  useEffect(() => {
    applyAll(activeVibe, viewMode);
  }, [activeVibe, viewMode, applyAll]);

  const handleDownload = async () => {
    setIsDownloading(true);
    setDownloadFeedback('');
    try {
      const { sizeKb } = await downloadEditedHtml(getActiveIframe());
      setDownloadFeedback(`Tersimpan (${sizeKb} KB)`);
      window.setTimeout(() => setDownloadFeedback(''), 3500);
    } catch {
      setDownloadFeedback('Coba tombol Salin Kode HTML');
      window.setTimeout(() => setDownloadFeedback(''), 4000);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyFullHtml = async () => {
    try {
      const { sizeKb } = await copyEditedHtml(getActiveIframe());
      setCopyFeedback(`Kode Disalin (${sizeKb} KB)`);
      window.setTimeout(() => setCopyFeedback(''), 3000);
    } catch {
      setCopyFeedback('Gagal menyalin');
      window.setTimeout(() => setCopyFeedback(''), 3000);
    }
  };

  return (
    <section id="hasil-edit" className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs font-medium text-[var(--app-muted)]">
            File HTML Sudah Diedit Langsung · 87 Materi, 2.546 Soal (18 Paket TO • KepmenPANRB 674/2026, E-Book Drive &amp; Al Faiz 2027), 50 Cheat Sheet, 155 Flashcard &amp; Yippie AI
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--app-text)] leading-tight text-balance">
            Road to NIP v6 — Versi Pastel Seimbang (Light & Dark Mode)
          </h1>
          <p className="text-sm sm:text-base text-[var(--app-muted)] leading-relaxed">
            Coba langsung hasil edit web aslimu di bawah ini. Klik{' '}
            <span className="font-medium text-[var(--app-text)]">Download File HTML</span> untuk
            unduh langsung via Blob (~3,28 MB), atau pakai{' '}
            <span className="font-medium text-[var(--app-text)]">Salin Kode HTML</span> jika
            browser memblokir unduhan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {downloadFeedback ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            {isDownloading
              ? 'Menyiapkan File...'
              : downloadFeedback || 'Download File HTML'}
          </button>

          <button
            type="button"
            onClick={handleCopyFullHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] hover:bg-[var(--app-surface-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copyFeedback ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copyFeedback || 'Salin Kode HTML'}
          </button>

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-medium bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] hover:bg-[var(--app-surface-hover)] transition-colors cursor-pointer whitespace-nowrap"
            title="Muat ulang preview HTML"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Vibe & Mode Controls */}
      <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 theme-surface-transition">
        <div className="flex flex-wrap items-center gap-2">
          {VIBE_OPTIONS.map((vibe) => {
            const isSelected = activeVibe === vibe.id;
            return (
              <button
                key={vibe.id}
                type="button"
                onClick={() => setActiveVibe(vibe.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all duration-300 ease-out cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[var(--app-surface-hover)] border-[var(--app-accent)] text-[var(--app-text)] shadow-sm'
                    : 'bg-[var(--app-canvas)] border-[var(--app-border)] text-[var(--app-muted)] hover:text-[var(--app-text)] hover:border-[var(--app-muted)]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-sm border border-black/15 shrink-0 ${vibe.swatchClass}`}
                />
                {vibe.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--app-canvas)] border border-[var(--app-border)] self-start xl:self-auto shrink-0 theme-surface-transition">
          <button
            type="button"
            onClick={() => setViewMode('dark')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'dark'
                ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)]'
                : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            Dark Mode
          </button>
          <button
            type="button"
            onClick={() => setViewMode('light')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'light'
                ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)]'
                : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            Light Mode
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'split'
                ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)]'
                : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Bandingkan 2 Mode
          </button>
        </div>
      </div>

      {/* Live Embedded Edited HTML */}
      {viewMode === 'split' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[var(--app-border)] overflow-hidden bg-[var(--app-surface)] flex flex-col">
            <div className="px-4 py-2.5 border-b border-[var(--app-border)] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--app-text)]">
                <Sun className="w-3.5 h-3.5 text-[var(--app-warm)]" />
                Light Mode · {VIBE_OPTIONS.find((v) => v.id === activeVibe)?.label}
              </span>
              <span className="font-mono text-[var(--app-muted)]">{DOWNLOAD_FILENAME}</span>
            </div>
            <iframe
              key={`light-${reloadKey}`}
              ref={lightIframeRef}
              src={EDITED_HTML_PREVIEW_URL}
              title="Preview Light Mode Road to NIP v6"
              onLoad={() => syncIframeAppearance(lightIframeRef.current, 'light', activeVibe)}
              className="w-full h-[640px] border-0 bg-white"
            />
          </div>

          <div className="rounded-2xl border border-[var(--app-border)] overflow-hidden bg-[var(--app-surface)] flex flex-col">
            <div className="px-4 py-2.5 border-b border-[var(--app-border)] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--app-text)]">
                <Moon className="w-3.5 h-3.5 text-[var(--app-accent)]" />
                Dark Mode · {VIBE_OPTIONS.find((v) => v.id === activeVibe)?.label}
              </span>
              <span className="font-mono text-[var(--app-muted)]">{DOWNLOAD_FILENAME}</span>
            </div>
            <iframe
              key={`dark-${reloadKey}`}
              ref={darkIframeRef}
              src={EDITED_HTML_PREVIEW_URL}
              title="Preview Dark Mode Road to NIP v6"
              onLoad={() => syncIframeAppearance(darkIframeRef.current, 'dark', activeVibe)}
              className="w-full h-[640px] border-0 bg-[#1C2030]"
            />
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--app-border)] overflow-hidden bg-[var(--app-surface)]">
          <div className="px-4 py-2.5 border-b border-[var(--app-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--app-text)]">
              <Maximize2 className="w-3.5 h-3.5 text-[var(--app-accent)]" />
              Live Preview Interaktif ({viewMode === 'dark' ? 'Dark Mode' : 'Light Mode'} ·{' '}
              {VIBE_OPTIONS.find((v) => v.id === activeVibe)?.label})
            </span>
            <span className="font-mono text-[var(--app-muted)]">{DOWNLOAD_FILENAME}</span>
          </div>
          <iframe
            key={`single-${reloadKey}`}
            ref={singleIframeRef}
            src={EDITED_HTML_PREVIEW_URL}
            title="Live Preview Road to NIP v6 Hasil Edit"
            onLoad={() => syncIframeAppearance(singleIframeRef.current, viewMode, activeVibe)}
            className="w-full h-[700px] border-0 bg-[#1C2030]"
          />
        </div>
      )}

      {/* Concise 4-Point Changelog */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 space-y-1.5 theme-surface-transition">
          <div className="text-xs font-mono text-[var(--app-accent)]">01 · Mid-Dark Canvas</div>
          <div className="text-sm font-semibold text-[var(--app-text)]">Tidak Terlalu Gelap</div>
          <p className="text-xs text-[var(--app-muted)] leading-relaxed">
            Background dark diubah dari hitam pekat (#070b14) ke slate-indigo lembut (#1C2030)
            dengan teks off-white (#E8ECF8) agar mata rileks saat baca materi panjang.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 space-y-1.5 theme-surface-transition">
          <div className="text-xs font-mono text-[var(--app-accent)]">02 · Fix Bug Specificity</div>
          <div className="text-sm font-semibold text-[var(--app-text)]">Bebas Bocor Warna Terang</div>
          <p className="text-xs text-[var(--app-muted)] leading-relaxed">
            Semua 9 vibe sekarang punya aturan khusus [data-theme="dark"][data-vibe="..."] sehingga
            pill, timer CAT, flashcard, dan opsi terpilih tidak lagi silau di Dark Mode.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 space-y-1.5 theme-surface-transition">
          <div className="text-xs font-mono text-[var(--app-accent)]">03 · 9 Gradasi Pastel</div>
          <div className="text-sm font-semibold text-[var(--app-text)]">Periwinkle Pengganti Cyber</div>
          <p className="text-xs text-[var(--app-muted)] leading-relaxed">
            Vibe Cyber neon diganti Periwinkle Cloud yang lembut. Hero banner pastel otomatis
            diturunkan kecerahannya ±18% saat Dark Mode dengan teks gelap kontras tinggi.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 space-y-1.5 theme-surface-transition">
          <div className="text-xs font-mono text-[var(--app-accent)]">04 · Komponen & Soal Aman</div>
          <div className="text-sm font-semibold text-[var(--app-text)]">100% Fitur Utuh</div>
          <p className="text-xs text-[var(--app-muted)] leading-relaxed">
            Badge lulus/gagal, timer mendesak, catatan bookmark, dan toast disesuaikan untuk Dark
            Mode; diagram SVG Figural tetap putih agar pola soal jelas.
          </p>
        </div>
      </div>
    </section>
  );
}
