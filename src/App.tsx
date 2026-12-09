import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Columns2,
  Copy,
  Download,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  DUAL_PASTEL_THEMES,
  generateDualCss,
  resolveModeTokens,
  type ColorMode,
  type DualModePastelTheme,
  type HeroVariant,
  type ModeTokens,
} from './data/themes';
import { EditedHtmlWorkbench } from './components/EditedHtmlWorkbench';
import { RoadToNipPreview } from './components/RoadToNipPreview';
import { TokenInspector } from './components/TokenInspector';
import { DesignPrinciples } from './components/DesignPrinciples';
import { downloadEditedHtml, EDITED_HTML_PREVIEW_URL } from './utils/downloadEditedHtml';
import { auth, logOut, signInWithGoogle } from './firebase';
import {
  fetchCloudStudyState,
  mergeLocalAndCloudState,
  readLocalStudyState,
  sanitizeStudyState,
  saveCloudStudyState,
  type StudySyncState,
  type ThemeMode,
  writeLocalStudyState,
} from './services/studySync';

type PreviewLayout = 'split' | 'dark' | 'light';

const THEME_GRADIENT_STRIP: Record<string, { soft: string; dusty: string }> = {
  'periwinkle-cloud': {
    soft: 'bg-gradient-to-r from-[#CFE0FF] via-[#DED5FF] to-[#EED8FA]',
    dusty: 'bg-gradient-to-r from-[#5C72BD] via-[#756DBB] to-[#946DB5]',
  },
  'matcha-breeze': {
    soft: 'bg-gradient-to-r from-[#C6EFE0] via-[#D4F0D3] to-[#E9F2CE]',
    dusty: 'bg-gradient-to-r from-[#3E826E] via-[#52876C] to-[#718A63]',
  },
  'sunset-peach': {
    soft: 'bg-gradient-to-r from-[#FAD8C8] via-[#F7D2E0] to-[#E4D4F7]',
    dusty: 'bg-gradient-to-r from-[#B86A66] via-[#A86485] to-[#856BA8]',
  },
  'cotton-sky': {
    soft: 'bg-gradient-to-r from-[#C7E5FA] via-[#CCEFF2] to-[#D3F2E5]',
    dusty: 'bg-gradient-to-r from-[#427BA6] via-[#3F8696] to-[#4A8C7D]',
  },
  'berry-milk': {
    soft: 'bg-gradient-to-r from-[#F5D2E3] via-[#E6D4F6] to-[#F5E3D4]',
    dusty: 'bg-gradient-to-r from-[#A86285] via-[#8B68A8] to-[#A87C63]',
  },
};

function applyPreviewVars(prefix: 'lt' | 'dk', tokens: ModeTokens) {
  const root = document.documentElement.style;
  root.setProperty(`--${prefix}-canvas`, tokens.canvas);
  root.setProperty(`--${prefix}-surface`, tokens.surface);
  root.setProperty(`--${prefix}-surface-hover`, tokens.surfaceHover);
  root.setProperty(`--${prefix}-border`, tokens.border);
  root.setProperty(`--${prefix}-text-primary`, tokens.textPrimary);
  root.setProperty(`--${prefix}-text-muted`, tokens.textMuted);
  root.setProperty(`--${prefix}-hero-from`, tokens.heroFrom);
  root.setProperty(`--${prefix}-hero-via`, tokens.heroVia);
  root.setProperty(`--${prefix}-hero-to`, tokens.heroTo);
  root.setProperty(`--${prefix}-hero-border`, tokens.heroBorder);
  root.setProperty(`--${prefix}-hero-text`, tokens.heroText);
  root.setProperty(`--${prefix}-hero-muted`, tokens.heroMuted);
  root.setProperty(`--${prefix}-hero-btn-bg`, tokens.heroBtnBg);
  root.setProperty(`--${prefix}-hero-btn-text`, tokens.heroBtnText);
  root.setProperty(`--${prefix}-hero-ghost-bg`, tokens.heroGhostBg);
  root.setProperty(`--${prefix}-hero-ghost-border`, tokens.heroGhostBorder);
  root.setProperty(`--${prefix}-hero-ghost-text`, tokens.heroGhostText);
  root.setProperty(`--${prefix}-accent-primary`, tokens.accentPrimary);
  root.setProperty(`--${prefix}-accent-ink`, tokens.accentInk);
  root.setProperty(`--${prefix}-accent-secondary`, tokens.accentSecondary);
  root.setProperty(`--${prefix}-accent-success`, tokens.accentSuccess);
  root.setProperty(`--${prefix}-accent-info`, tokens.accentInfo);
}

export default function App() {
  const [appMode, setAppMode] = useState<'study' | 'studio'>('study');
  const [selectedId, setSelectedId] = useState<string>(DUAL_PASTEL_THEMES[0].id);
  const [previewLayout, setPreviewLayout] = useState<PreviewLayout>('split');
  const [heroVariant, setHeroVariant] = useState<HeroVariant>('soft-pastel');
  const [previewTab, setPreviewTab] = useState<'home' | 'cat'>('home');
  const [copiedCss, setCopiedCss] = useState<boolean>(false);
  const [headerDownloadStatus, setHeaderDownloadStatus] = useState<string>('');

  // Cloud Sync & Theme Persistence State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [studyTheme, setStudyTheme] = useState<ThemeMode>(() => readLocalStudyState().theme);

  const studyIframeRef = useRef<HTMLIFrameElement | null>(null);
  const cloudHydratedRef = useRef<boolean>(false);
  const cloudDocExistsRef = useRef<boolean>(false);
  const latestStateRef = useRef<StudySyncState>(readLocalStudyState());
  const lastSavedHashRef = useRef<string>('');
  const saveTimerRef = useRef<number | null>(null);
  const userRef = useRef<User | null>(null);

  const pushStateToIframe = useCallback((state: StudySyncState) => {
    try {
      studyIframeRef.current?.contentWindow?.postMessage(
        { type: 'RNIP_APPLY_CLOUD_STATE', state },
        window.location.origin
      );
    } catch {
      // Ignore if iframe not mounted yet
    }
  }, []);

  const persistToCloud = useCallback(async (uid: string, state: StudySyncState) => {
    const hash = JSON.stringify(state);
    if (hash === lastSavedHashRef.current) return;
    setSyncStatus('Menyimpan...');
    try {
      await saveCloudStudyState(uid, state, cloudDocExistsRef.current);
      cloudDocExistsRef.current = true;
      lastSavedHashRef.current = hash;
      setSyncStatus('Tersimpan di Cloud');
      window.setTimeout(() => {
        setSyncStatus((prev) => (prev === 'Tersimpan di Cloud' ? '' : prev));
      }, 2500);
    } catch (err) {
      console.error('Cloud sync write error:', err);
      setSyncStatus('Gagal sync');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      userRef.current = nextUser;
      setUser(nextUser);
      setAuthReady(true);
      cloudHydratedRef.current = false;
      cloudDocExistsRef.current = false;
      lastSavedHashRef.current = '';

      if (!nextUser) {
        setSyncStatus('');
        return;
      }

      if (!nextUser.emailVerified) {
        setSyncStatus('Email belum terverifikasi');
        return;
      }

      setSyncStatus('Memuat Cloud...');
      try {
        const res = await fetchCloudStudyState(nextUser.uid);
        const localNow = sanitizeStudyState(latestStateRef.current);

        if (res.exists && res.state) {
          cloudDocExistsRef.current = true;
          const merged = mergeLocalAndCloudState(localNow, res.state);
          latestStateRef.current = merged;
          writeLocalStudyState(merged);
          setStudyTheme(merged.theme);
          pushStateToIframe(merged);

          if (JSON.stringify(merged) !== JSON.stringify(res.state)) {
            await saveCloudStudyState(nextUser.uid, merged, true);
          }
          lastSavedHashRef.current = JSON.stringify(merged);
        } else {
          await saveCloudStudyState(nextUser.uid, localNow, false);
          cloudDocExistsRef.current = true;
          lastSavedHashRef.current = JSON.stringify(localNow);
          writeLocalStudyState(localNow);
        }

        cloudHydratedRef.current = true;
        setSyncStatus('Tersimpan di Cloud');
        window.setTimeout(() => {
          setSyncStatus((prev) => (prev === 'Tersimpan di Cloud' ? '' : prev));
        }, 2500);
      } catch (err) {
        console.error('Cloud sync hydrate error:', err);
        setSyncStatus('Gagal memuat Cloud');
      }
    });

    return () => {
      unsub();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [pushStateToIframe]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; state?: Partial<StudySyncState> } | null;
      if (!data || typeof data !== 'object' || !data.state) return;

      if (data.type === 'RNIP_READY') {
        if (userRef.current && cloudHydratedRef.current) {
          pushStateToIframe(latestStateRef.current);
        } else {
          const clean = sanitizeStudyState(data.state);
          latestStateRef.current = clean;
          setStudyTheme(clean.theme);
          writeLocalStudyState(clean);
        }
      } else if (data.type === 'RNIP_STATE_CHANGED') {
        const prev = latestStateRef.current;
        const clean = sanitizeStudyState(data.state);
        const appearanceChanged =
          clean.theme !== prev.theme || clean.vibe !== prev.vibe;
        latestStateRef.current = clean;
        setStudyTheme(clean.theme);
        writeLocalStudyState(clean);

        const activeUser = userRef.current;
        if (activeUser && activeUser.emailVerified && cloudHydratedRef.current) {
          if (saveTimerRef.current !== null) {
            window.clearTimeout(saveTimerRef.current);
          }
          saveTimerRef.current = window.setTimeout(() => {
            saveTimerRef.current = null;
            void persistToCloud(activeUser.uid, latestStateRef.current);
          }, appearanceChanged ? 250 : 1000);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [persistToCloud, pushStateToIframe]);

  const handleCloudSignIn = async () => {
    setSyncStatus('Membuka Google...');
    try {
      await signInWithGoogle();
    } catch {
      setSyncStatus('Login dibatalkan');
      window.setTimeout(() => setSyncStatus(''), 2500);
    }
  };

  const handleCloudSignOut = async () => {
    try {
      await logOut();
      setSyncStatus('');
    } catch {
      setSyncStatus('Gagal keluar');
    }
  };

  const selectedTheme: DualModePastelTheme = useMemo(
    () => DUAL_PASTEL_THEMES.find((t) => t.id === selectedId) ?? DUAL_PASTEL_THEMES[0],
    [selectedId]
  );

  const lightTokens = useMemo(
    () => resolveModeTokens(selectedTheme, 'light', heroVariant),
    [selectedTheme, heroVariant]
  );

  const darkTokens = useMemo(
    () => resolveModeTokens(selectedTheme, 'dark', heroVariant),
    [selectedTheme, heroVariant]
  );

  // Follow user's active study theme in study mode; Studio follows preview layout
  const shellMode: ColorMode =
    appMode === 'study'
      ? studyTheme
      : previewLayout === 'light'
        ? 'light'
        : 'dark';
  const shellTokens = shellMode === 'light' ? lightTokens : darkTokens;

  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--app-canvas', shellTokens.canvas);
    root.setProperty('--app-surface', shellTokens.surface);
    root.setProperty('--app-surface-hover', shellTokens.surfaceHover);
    root.setProperty('--app-border', shellTokens.border);
    root.setProperty('--app-text', shellTokens.textPrimary);
    root.setProperty('--app-muted', shellTokens.textMuted);
    root.setProperty('--app-accent', shellTokens.accentPrimary);
    root.setProperty('--app-accent-ink', shellTokens.accentInk);
    root.setProperty('--app-warm', shellTokens.accentSecondary);
    root.setProperty('--app-success', shellTokens.accentSuccess);
    root.setProperty('--app-info', shellTokens.accentInfo);
    root.setProperty('--app-aura-from', shellTokens.heroFrom);
    root.setProperty('--app-aura-via', shellTokens.heroVia);
    root.setProperty('--app-aura-to', shellTokens.heroTo);

    applyPreviewVars('lt', lightTokens);
    applyPreviewVars('dk', darkTokens);
  }, [shellTokens, lightTokens, darkTokens]);

  const handleCopyDualCss = async () => {
    try {
      await navigator.clipboard.writeText(generateDualCss(selectedTheme, heroVariant));
      setCopiedCss(true);
      setTimeout(() => setCopiedCss(false), 1800);
    } catch {
      setCopiedCss(false);
    }
  };

  const handleHeaderDownload = async () => {
    setHeaderDownloadStatus('Mengunduh...');
    try {
      const { sizeKb } = await downloadEditedHtml(studyIframeRef.current);
      setHeaderDownloadStatus(`Tersimpan (${sizeKb} KB)`);
      setTimeout(() => setHeaderDownloadStatus(''), 3000);
    } catch {
      setHeaderDownloadStatus('Gagal');
      setTimeout(() => setHeaderDownloadStatus(''), 3000);
    }
  };

  if (appMode === 'study') {
    const firstName = user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Akun';
    return (
      <div className="flex flex-col h-dvh w-screen bg-[var(--app-canvas)] text-[var(--app-text)] overflow-hidden">
        <div className="h-10 shrink-0 px-3 sm:px-5 border-b border-[var(--app-border)] bg-[var(--app-surface)] flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="font-bold text-[var(--app-text)] truncate">
              Road to NIP v6
            </span>
            <span className="hidden lg:inline text-[var(--app-muted)] truncate">
              · 87 Materi · 2.546 Soal · 50 Cheat Sheet · Yippie AI Aktif
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {authReady && (
              user ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--app-canvas)] border border-[var(--app-border)] text-[var(--app-text)] whitespace-nowrap">
                  <Cloud className="w-3 h-3 text-[var(--app-success)] shrink-0" />
                  <span className="font-medium truncate max-w-[110px] sm:max-w-[160px]">
                    {syncStatus || `${firstName} · Cloud`}
                  </span>
                  <button
                    type="button"
                    onClick={handleCloudSignOut}
                    title="Keluar dari Cloud Sync"
                    className="ml-0.5 text-[var(--app-muted)] hover:text-[var(--app-text)] cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleCloudSignIn}
                  title="Login Google agar Dark Mode & seluruh progres tersimpan otomatis lintas link & perangkat"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold bg-[var(--app-canvas)] border border-[var(--app-border)] text-[var(--app-text)] hover:bg-[var(--app-surface-hover)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CloudOff className="w-3 h-3 text-[var(--app-warm)]" />
                  <span>{syncStatus || 'Sync Cloud'}</span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={handleHeaderDownload}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium bg-[var(--app-canvas)] border border-[var(--app-border)] text-[var(--app-text)] hover:bg-[var(--app-surface-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {headerDownloadStatus.startsWith('Tersimpan') ? (
                <Check className="w-3 h-3" />
              ) : (
                <Download className="w-3 h-3" />
              )}
              {headerDownloadStatus || 'Download HTML'}
            </button>
            <button
              type="button"
              onClick={() => setAppMode('studio')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              Theme Studio
            </button>
          </div>
        </div>
        <iframe
          ref={studyIframeRef}
          src={EDITED_HTML_PREVIEW_URL}
          title="Road to NIP v6 — Belajar SKD CPNS 2026"
          onLoad={() => {
            if (userRef.current && cloudHydratedRef.current) {
              pushStateToIframe(latestStateRef.current);
            }
          }}
          className={`w-full flex-1 border-0 ${
            studyTheme === 'dark' ? 'bg-[#090d16]' : 'bg-[#f6f7ff]'
          }`}
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[var(--app-canvas)] text-[var(--app-text)] theme-surface-transition overflow-x-clip">
      {/* Morphing atmospheric pastel aura layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 studio-ambient-bg"
      />
      <div className="relative z-10">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[var(--app-border)] bg-[var(--app-canvas)]/88 backdrop-blur-md theme-surface-transition">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAppMode('study')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] hover:bg-[var(--app-surface-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              ← Mode Belajar Full
            </button>
            <a
              href="#hasil-edit"
              className="text-base font-bold tracking-tight text-[var(--app-text)] whitespace-nowrap shrink-0"
            >
              PastelDark Studio
            </a>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--app-muted)]">
            <a
              href="#hasil-edit"
              className="hover:text-[var(--app-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Hasil Edit HTML
            </a>
            <a
              href="#preview"
              onClick={() => setPreviewTab('home')}
              className="hover:text-[var(--app-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Explorer 5 Tema
            </a>
            <a
              href="#tokens"
              className="hover:text-[var(--app-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Token & WCAG
            </a>
            <a
              href="#panduan"
              className="hover:text-[var(--app-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Panduan
            </a>
          </nav>

          <button
            type="button"
            onClick={handleHeaderDownload}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:opacity-90 transition-all duration-300 ease-out cursor-pointer whitespace-nowrap shrink-0"
          >
            {headerDownloadStatus.startsWith('Tersimpan') ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            {headerDownloadStatus || 'Download HTML'}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-14">
        {/* Live Patched Road to NIP v6 HTML Workbench + Download */}
        <EditedHtmlWorkbench />

        {/* Divider + Theme Explorer */}
        <section className="space-y-6 pt-8 border-t border-[var(--app-border)]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-3xl space-y-2">
              <div className="text-xs font-medium text-[var(--app-muted)]">
                Explorer Palet & Audit Kontras · Referensi Token Warna
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--app-text)] leading-tight">
                Eksplorasi 5 Tema Pastel & Salin Token CSS
              </h2>
              <p className="text-sm text-[var(--app-muted)] leading-relaxed">
                Ingin melihat perbandingan kode warna Light vs Dark Mode dan rasio kontras WCAG
                2.1 untuk tiap tema? Pilih salah satu palet di bawah.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyDualCss}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] hover:bg-[var(--app-surface-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {copiedCss ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCss ? 'CSS Disalin' : 'Salin CSS 2 Mode'}
            </button>
          </div>

          {/* 5 Pastel Gradient Theme Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {DUAL_PASTEL_THEMES.map((theme) => {
              const isSelected = selectedId === theme.id;
              const strip = THEME_GRADIENT_STRIP[theme.id];
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(theme.id)}
                  className={`group relative overflow-hidden text-left rounded-xl p-4 border cursor-pointer flex flex-col justify-between gap-3 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isSelected
                      ? 'bg-[var(--app-surface-hover)] border-[var(--app-accent)] ring-1 ring-[var(--app-accent)]/40 -translate-y-0.5 shadow-[0_10px_28px_-14px_var(--app-accent)]'
                      : 'bg-[var(--app-surface)] border-[var(--app-border)] hover:border-[var(--app-muted)] hover:bg-[var(--app-surface-hover)]/65 hover:-translate-y-0.5 hover:shadow-md'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Dual-layer cross-fading pastel gradient preview bar */}
                    <div className="relative h-10 w-full rounded-lg overflow-hidden border border-black/10">
                      <div
                        className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] ${strip.soft} ${
                          heroVariant === 'soft-pastel' ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <div
                        className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] ${strip.dusty} ${
                          heroVariant === 'dusty-pastel' ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[var(--app-accent)] text-[var(--app-accent-ink)] flex items-center justify-center shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[2.75]" />
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[var(--app-text)] transition-colors duration-400">
                        {theme.name}
                      </div>
                      <div className="text-xs text-[var(--app-muted)] mt-0.5 transition-colors duration-400">
                        {theme.paletteLabel}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--app-muted)] leading-relaxed transition-colors duration-500">
                    {theme.recommended ? 'Rekomendasi · ' : ''}
                    {theme.tagline}
                  </p>

                  {/* Animated bottom gradient indicator bar */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      heroVariant === 'soft-pastel' ? strip.soft : strip.dusty
                    } ${isSelected ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-50'}`}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Preview Controls + Road to NIP Preview */}
        <section id="preview" className="space-y-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-1">
            <div key={`${selectedTheme.id}-${heroVariant}`} className="space-y-1 animate-theme-reveal">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold text-[var(--app-text)]">
                  {selectedTheme.name}
                </span>
                <span className="text-[var(--app-muted)]" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs text-[var(--app-muted)]">
                  {selectedTheme.paletteLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--app-muted)] max-w-2xl">
                {selectedTheme.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {/* Hero Pastel Style Switcher */}
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] theme-surface-transition">
                <button
                  type="button"
                  onClick={() => setHeroVariant('soft-pastel')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-300 ease-out cursor-pointer whitespace-nowrap ${
                    heroVariant === 'soft-pastel'
                      ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-sm'
                      : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                  }`}
                >
                  Pastel Cerah + Teks Gelap
                </button>
                <button
                  type="button"
                  onClick={() => setHeroVariant('dusty-pastel')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-300 ease-out cursor-pointer whitespace-nowrap ${
                    heroVariant === 'dusty-pastel'
                      ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-sm'
                      : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                  }`}
                >
                  Dusty Pastel + Teks Putih
                </button>
              </div>

              {/* Dual / Light / Dark Mode Switcher */}
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] theme-surface-transition">
                <button
                  type="button"
                  onClick={() => setPreviewLayout('split')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-300 ease-out cursor-pointer whitespace-nowrap ${
                    previewLayout === 'split'
                      ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-sm'
                      : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  2 Mode
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLayout('light')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-300 ease-out cursor-pointer whitespace-nowrap ${
                    previewLayout === 'light'
                      ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-sm'
                      : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLayout('dark')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-300 ease-out cursor-pointer whitespace-nowrap ${
                    previewLayout === 'dark'
                      ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-sm'
                      : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
              </div>
            </div>
          </div>

          {previewLayout === 'split' ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
              <div className="space-y-2 flex flex-col">
                <div className="flex items-center justify-between text-xs text-[var(--app-muted)] px-1">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--app-text)]">
                    <Sun className="w-3.5 h-3.5 text-[var(--app-warm)]" />
                    Light Mode
                  </span>
                  <span className="font-mono">
                    {lightTokens.heroFrom} → {lightTokens.heroTo}
                  </span>
                </div>
                <RoadToNipPreview
                  themeName={selectedTheme.name}
                  mode="light"
                  compact
                  previewTab={previewTab}
                  onPreviewTabChange={setPreviewTab}
                />
              </div>

              <div className="space-y-2 flex flex-col">
                <div className="flex items-center justify-between text-xs text-[var(--app-muted)] px-1">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--app-text)]">
                    <Moon className="w-3.5 h-3.5 text-[var(--app-accent)]" />
                    Dark Mode
                  </span>
                  <span className="font-mono">
                    {darkTokens.heroFrom} → {darkTokens.heroTo}
                  </span>
                </div>
                <RoadToNipPreview
                  themeName={selectedTheme.name}
                  mode="dark"
                  compact
                  previewTab={previewTab}
                  onPreviewTabChange={setPreviewTab}
                />
              </div>
            </div>
          ) : (
            <RoadToNipPreview
              themeName={selectedTheme.name}
              mode={previewLayout}
              previewTab={previewTab}
              onPreviewTabChange={setPreviewTab}
              onToggleMode={() =>
                setPreviewLayout((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
            />
          )}
        </section>

        {/* Paired Light & Dark Token Inspector */}
        <TokenInspector theme={selectedTheme} heroVariant={heroVariant} />

        {/* 4 Design Principles */}
        <DesignPrinciples />
      </main>

      <footer className="border-t border-[var(--app-border)] mt-12 theme-surface-transition">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--app-muted)]">
          <span>PastelDark Studio · Tema Gradasi Pastel Seimbang untuk Road to NIP</span>
          <span>Siap pakai untuk Light Mode & Dark Mode (WCAG 2.1)</span>
        </div>
      </footer>
      </div>
    </div>
  );
}
