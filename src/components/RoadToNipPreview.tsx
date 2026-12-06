import { useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Calendar,
  CheckCircle2,
  Flame,
  GraduationCap,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Target,
  Timer,
  Zap,
} from 'lucide-react';
import type { ColorMode } from '../data/themes';

const QUOTES = [
  'Slow progress is still progress. Yang penting hari ini lebih paham daripada kemarin!',
  'Konsisten 15 soal sehari jauh lebih kuat daripada sistem kebut semalam.',
  'Setiap kesalahan di latihan hari ini menyelamatkan poinmu di ruang CAT nanti.',
  'Tarik napas sebentar, pahami polanya, lalu lanjut pelan tapi pasti menuju NIP.',
];

const MODE_CLASS_MAP = {
  light: {
    canvas: 'bg-[var(--lt-canvas)]',
    surface: 'bg-[var(--lt-surface)]',
    surfaceHover: 'hover:bg-[var(--lt-surface-hover)]',
    surfaceActive: 'bg-[var(--lt-surface-hover)]',
    border: 'border-[var(--lt-border)]',
    textPrimary: 'text-[var(--lt-text-primary)]',
    textMuted: 'text-[var(--lt-text-muted)]',
    hoverTextPrimary: 'hover:text-[var(--lt-text-primary)]',
    heroGradient: 'hero-gradient-lt',
    heroBorder: 'border-[var(--lt-hero-border)]',
    heroText: 'text-[var(--lt-hero-text)]',
    heroMuted: 'text-[var(--lt-hero-muted)]',
    heroBtnBg: 'bg-[var(--lt-hero-btn-bg)]',
    heroBtnText: 'text-[var(--lt-hero-btn-text)]',
    heroGhostBg: 'bg-[var(--lt-hero-ghost-bg)]',
    heroGhostBorder: 'border-[var(--lt-hero-ghost-border)]',
    heroGhostText: 'text-[var(--lt-hero-ghost-text)]',
    accentBg: 'bg-[var(--lt-accent-primary)]',
    accentText: 'text-[var(--lt-accent-primary)]',
    accentBorder: 'border-[var(--lt-accent-primary)]',
    accentRing: 'focus:ring-[var(--lt-accent-primary)]',
    accentInk: 'text-[var(--lt-accent-ink)]',
    warmText: 'text-[var(--lt-accent-secondary)]',
    successText: 'text-[var(--lt-accent-success)]',
    successBg: 'bg-[var(--lt-accent-success)]',
    infoText: 'text-[var(--lt-accent-info)]',
  },
  dark: {
    canvas: 'bg-[var(--dk-canvas)]',
    surface: 'bg-[var(--dk-surface)]',
    surfaceHover: 'hover:bg-[var(--dk-surface-hover)]',
    surfaceActive: 'bg-[var(--dk-surface-hover)]',
    border: 'border-[var(--dk-border)]',
    textPrimary: 'text-[var(--dk-text-primary)]',
    textMuted: 'text-[var(--dk-text-muted)]',
    hoverTextPrimary: 'hover:text-[var(--dk-text-primary)]',
    heroGradient: 'hero-gradient-dk',
    heroBorder: 'border-[var(--dk-hero-border)]',
    heroText: 'text-[var(--dk-hero-text)]',
    heroMuted: 'text-[var(--dk-hero-muted)]',
    heroBtnBg: 'bg-[var(--dk-hero-btn-bg)]',
    heroBtnText: 'text-[var(--dk-hero-btn-text)]',
    heroGhostBg: 'bg-[var(--dk-hero-ghost-bg)]',
    heroGhostBorder: 'border-[var(--dk-hero-ghost-border)]',
    heroGhostText: 'text-[var(--dk-hero-ghost-text)]',
    accentBg: 'bg-[var(--dk-accent-primary)]',
    accentText: 'text-[var(--dk-accent-primary)]',
    accentBorder: 'border-[var(--dk-accent-primary)]',
    accentRing: 'focus:ring-[var(--dk-accent-primary)]',
    accentInk: 'text-[var(--dk-accent-ink)]',
    warmText: 'text-[var(--dk-accent-secondary)]',
    successText: 'text-[var(--dk-accent-success)]',
    successBg: 'bg-[var(--dk-accent-success)]',
    infoText: 'text-[var(--dk-accent-info)]',
  },
} as const;

interface RoadToNipPreviewProps {
  themeName: string;
  mode: ColorMode;
  compact?: boolean;
  previewTab: 'home' | 'cat';
  onPreviewTabChange: (tab: 'home' | 'cat') => void;
  onToggleMode?: () => void;
}

export function RoadToNipPreview({
  themeName,
  mode,
  compact = false,
  previewTab,
  onPreviewTabChange,
  onToggleMode,
}: RoadToNipPreviewProps) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [solvedCount, setSolvedCount] = useState(5);
  const [targetCount] = useState(15);
  const [bookmarked, setBookmarked] = useState(2);
  const [examDate, setExamDate] = useState<string>('');
  const [editingDate, setEditingDate] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>('B');

  const c = MODE_CLASS_MAP[mode];

  const daysUntilExam = (() => {
    if (!examDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(examDate);
    target.setHours(0, 0, 0, 0);
    return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  })();

  const progressWidthClass = (() => {
    const ratio = Math.min(1, solvedCount / targetCount);
    if (ratio === 0) return 'w-0';
    if (ratio < 0.15) return 'w-1/12';
    if (ratio < 0.25) return 'w-1/5';
    if (ratio < 0.35) return 'w-1/3';
    if (ratio < 0.45) return 'w-2/5';
    if (ratio < 0.55) return 'w-1/2';
    if (ratio < 0.65) return 'w-3/5';
    if (ratio < 0.75) return 'w-2/3';
    if (ratio < 0.85) return 'w-4/5';
    if (ratio < 0.99) return 'w-11/12';
    return 'w-full';
  })();

  return (
    <div
      className={`rounded-2xl border ${c.border} ${c.canvas} ${c.textPrimary} overflow-hidden theme-surface-transition`}
    >
      {/* Simulated Road to NIP Top Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          compact ? 'px-4 py-3' : 'px-5 sm:px-7 py-3.5'
        } border-b ${c.border} ${c.surface} theme-surface-transition`}
      >
        <button
          type="button"
          onClick={() => onPreviewTabChange('home')}
          title="Kembali ke Beranda"
          className="flex items-center gap-2 shrink-0 cursor-pointer hover:opacity-80 transition-opacity text-left"
        >
          <GraduationCap className={`w-4 h-4 ${c.accentText}`} />
          <span className={`font-bold text-sm tracking-tight whitespace-nowrap ${c.textPrimary}`}>
            Road to NIP
          </span>
          {!compact && (
            <span className={`text-xs ${c.textMuted} hidden sm:inline whitespace-nowrap`}>
              · SKD CPNS
            </span>
          )}
        </button>

        <nav className="flex items-center gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => onPreviewTabChange('home')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              previewTab === 'home'
                ? `${c.accentBg} ${c.accentInk}`
                : `${c.textMuted} ${c.hoverTextPrimary} ${c.surfaceHover}`
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onPreviewTabChange('cat')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              previewTab === 'cat'
                ? `${c.accentBg} ${c.accentInk}`
                : `${c.textMuted} ${c.hoverTextPrimary} ${c.surfaceHover}`
            }`}
          >
            Try Out CAT
          </button>
          {!compact && (
            <>
              <span className={`px-2 py-1.5 text-xs ${c.textMuted} whitespace-nowrap hidden md:inline`}>
                Materi (62)
              </span>
              <span className={`px-2 py-1.5 text-xs ${c.textMuted} whitespace-nowrap hidden lg:inline`}>
                Flashcard
              </span>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {!compact && (
            <span className={`text-xs ${c.textMuted} hidden sm:inline whitespace-nowrap`}>
              {themeName}
            </span>
          )}
          {onToggleMode ? (
            <button
              type="button"
              onClick={onToggleMode}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${c.border} ${c.canvas} ${c.textPrimary} ${c.surfaceHover} transition-colors cursor-pointer whitespace-nowrap`}
            >
              {mode === 'dark' ? (
                <>
                  <Sun className={`w-3.5 h-3.5 ${c.warmText}`} />
                  Light
                </>
              ) : (
                <>
                  <Moon className={`w-3.5 h-3.5 ${c.accentText}`} />
                  Dark
                </>
              )}
            </button>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${c.textMuted} whitespace-nowrap`}
            >
              {mode === 'dark' ? (
                <>
                  <Moon className={`w-3.5 h-3.5 ${c.accentText}`} />
                  Dark Mode
                </>
              ) : (
                <>
                  <Sun className={`w-3.5 h-3.5 ${c.warmText}`} />
                  Light Mode
                </>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className={`${compact ? 'p-4 space-y-3.5' : 'p-5 sm:p-7 space-y-5'}`}>
        {previewTab === 'home' ? (
          <>
            {/* Pastel Gradient Hero Banner */}
            <div
              className={`rounded-xl border ${c.heroBorder} ${c.heroGradient} ${
                compact ? 'p-4 sm:p-5' : 'p-6 sm:p-7'
              } theme-surface-transition`}
            >
              <div className={`text-xs font-medium ${c.heroMuted} mb-2`}>
                Daily Study Hub · Pejuang NIP
              </div>

              <h3
                className={`${
                  compact ? 'text-lg' : 'text-xl sm:text-2xl'
                } font-bold tracking-tight ${c.heroText} leading-snug max-w-2xl text-balance`}
              >
                Pelan-pelan tapi pasti, yuk cicil NIP dari hari ini!
              </h3>

              <p
                className={`mt-2 ${
                  compact ? 'text-xs' : 'text-sm'
                } leading-relaxed ${c.heroMuted} max-w-2xl`}
              >
                Semua materi TWK, TIU, TKP beserta Cheat Sheet, Flashcard Active Recall,
                Analitik Kelemahan, dan Simulator CAT 110 soal dengan Auto-Save siap nemenin
                proses belajarmu tiap hari.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPreviewTabChange('cat')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border ${c.heroGhostBg} ${c.heroGhostBorder} ${c.heroGhostText} hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Gas Try Out CAT
                </button>

                <button
                  type="button"
                  onClick={() => onPreviewTabChange('cat')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border ${c.heroGhostBg} ${c.heroGhostBorder} ${c.heroGhostText} hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Baca Materi
                </button>

                {!compact && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSolvedCount((n) => Math.min(targetCount, n + 1))}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border ${c.heroGhostBg} ${c.heroGhostBorder} ${c.heroGhostText} hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0`}
                    >
                      <Timer className="w-3.5 h-3.5" />
                      Speed Drill 60 Detik
                    </button>

                    <button
                      type="button"
                      onClick={() => setBookmarked((b) => b + 1)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border ${c.heroGhostBg} ${c.heroGhostBorder} ${c.heroGhostText} hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0 tabular-nums`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      Bookmark ({bookmarked})
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Motivation Quote Bar */}
            <div
              className={`rounded-xl border ${c.border} ${c.surface} px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 theme-surface-transition`}
            >
              <p className={`${compact ? 'text-xs' : 'text-sm'} ${c.textPrimary} leading-relaxed`}>
                &ldquo;{QUOTES[quoteIdx]}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQuoteIdx((i) => (i + 1) % QUOTES.length)}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${c.border} ${c.canvas} ${c.textPrimary} ${c.surfaceHover} transition-colors duration-300 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto`}
              >
                <RefreshCw className={`w-3 h-3 ${c.infoText}`} />
                Ganti
              </button>
            </div>

            {/* 3 Metric Cards */}
            <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-3 gap-3' : 'md:grid-cols-3 gap-4'}`}>
              {/* Countdown SKD */}
              <div
                className={`rounded-xl border ${c.border} ${c.surface} ${
                  compact ? 'p-3.5' : 'p-5'
                } flex flex-col justify-between gap-2.5 theme-surface-transition`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-medium ${c.textMuted}`}>Countdown SKD</span>
                  <button
                    type="button"
                    onClick={() => setEditingDate((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${c.border} ${c.canvas} ${c.textPrimary} ${c.surfaceHover} transition-colors cursor-pointer whitespace-nowrap`}
                  >
                    <Calendar className={`w-3 h-3 ${c.infoText}`} />
                    {editingDate ? 'Tutup' : 'Atur'}
                  </button>
                </div>

                {editingDate ? (
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => {
                      setExamDate(e.target.value);
                      setEditingDate(false);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs border ${c.border} ${c.canvas} ${c.textPrimary} focus:outline-none focus:ring-2 ${c.accentRing}`}
                  />
                ) : (
                  <div>
                    <div
                      className={`${
                        compact ? 'text-base' : 'text-xl'
                      } font-bold ${c.infoText} tabular-nums`}
                    >
                      {daysUntilExam !== null
                        ? daysUntilExam > 0
                          ? `H-${daysUntilExam} Hari`
                          : daysUntilExam === 0
                            ? 'Hari Ini!'
                            : 'Sudah Lewat'
                        : 'Belum diatur'}
                    </div>
                    <p className={`text-xs ${c.textMuted} mt-0.5`}>
                      {examDate ? `Tes: ${examDate}` : 'Atur tanggal tesmu'}
                    </p>
                  </div>
                )}
              </div>

              {/* Daily Streak */}
              <div
                className={`rounded-xl border ${c.border} ${c.surface} ${
                  compact ? 'p-3.5' : 'p-5'
                } flex items-center justify-between gap-2 theme-surface-transition`}
              >
                <div>
                  <div className={`text-xs font-medium ${c.textMuted}`}>Daily Streak</div>
                  <div
                    className={`${
                      compact ? 'text-base' : 'text-xl'
                    } font-bold ${c.warmText} mt-1.5 tabular-nums`}
                  >
                    2 Hari
                  </div>
                  <p className={`text-xs ${c.textMuted} mt-0.5`}>Aktif belajar</p>
                </div>
                <div
                  className={`w-9 h-9 rounded-xl ${c.canvas} border ${c.border} flex items-center justify-center shrink-0 theme-surface-transition`}
                >
                  <Flame className={`w-4 h-4 ${c.warmText}`} />
                </div>
              </div>

              {/* Target Soal */}
              <div
                className={`rounded-xl border ${c.border} ${c.surface} ${
                  compact ? 'p-3.5' : 'p-5'
                } flex flex-col justify-between gap-2.5 theme-surface-transition`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-medium ${c.textMuted} flex items-center gap-1`}>
                    <Target className={`w-3.5 h-3.5 ${c.successText}`} />
                    Target Soal
                  </span>
                  <span className={`text-xs font-mono font-semibold ${c.successText} tabular-nums`}>
                    {solvedCount}/{targetCount}
                  </span>
                </div>

                <div className={`w-full h-2 rounded-full ${c.canvas} overflow-hidden`}>
                  <div
                    className={`h-full rounded-full ${c.successBg} transition-all duration-200 ${progressWidthClass}`}
                  />
                </div>

                <div className="flex items-center justify-between gap-1.5">
                  <span className={`text-xs ${c.textMuted} tabular-nums truncate`}>
                    {solvedCount >= targetCount
                      ? 'Target tercapai!'
                      : `Sisa ${targetCount - solvedCount} soal`}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSolvedCount((n) => Math.min(targetCount, n + 1))}
                      aria-label="Tambah 1 soal"
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-medium border ${c.border} ${c.canvas} ${c.textPrimary} ${c.surfaceHover} transition-colors cursor-pointer`}
                    >
                      <Plus className="w-3 h-3" />1
                    </button>
                    <button
                      type="button"
                      onClick={() => setSolvedCount(0)}
                      aria-label="Reset progress"
                      className={`p-1 rounded-md border ${c.border} ${c.canvas} ${c.textMuted} ${c.hoverTextPrimary} ${c.surfaceHover} transition-colors cursor-pointer`}
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Modern CAT BKN Try Out Preview */
          <div className="space-y-3.5">
            {/* Colored SUB-TES AKTIF Banner */}
            <div className="rounded-xl bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#3b82f6] text-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
              <div>
                <div className="text-[10px] font-bold tracking-wider uppercase text-blue-100/90">
                  SUB-TES AKTIF
                </div>
                <div className="text-sm sm:text-base font-extrabold leading-snug">
                  TIU - Kecukupan Data
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/25 border border-white/20 px-3 py-1 font-mono text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
                <Timer className="w-3.5 h-3.5" />
                01:22:17
              </div>
            </div>

            {/* Question Card */}
            <div className={`rounded-xl border ${c.border} ${c.surface} p-4 sm:p-5 space-y-4`}>
              <div className={`flex items-center justify-between gap-2 pb-2.5 border-b ${c.border}`}>
                <span className="text-xs sm:text-sm font-bold text-[#2563eb] dark:text-[#93c5fd] tabular-nums">
                  Soal No. 34 dari 110
                </span>
                <span className={`text-xs font-medium ${c.textMuted} tabular-nums`}>
                  Bobot Benar: +5
                </span>
              </div>

              <div className={`${compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-[15px]'} leading-relaxed ${c.textPrimary} space-y-1.5`}>
                <p className="font-medium">
                  Berapakah nilai rata-rata dari 5 bilangan bulat berurutan?
                </p>
                <p className={`${c.textMuted} text-xs sm:text-sm`}>
                  Pernyataan (1): Bilangan terkecil adalah n − 2.
                  <br />
                  Pernyataan (2): Median dari kumpulan bilangan tersebut adalah 15.
                </p>
              </div>

              <div className="space-y-2">
                {[
                  { id: 'A', text: 'Pernyataan (1) SAJA cukup, (2) tidak cukup.' },
                  { id: 'B', text: 'Pernyataan (2) SAJA cukup, (1) tidak cukup.' },
                  { id: 'C', text: 'DUA pernyataan BERSAMA-SAMA cukup.' },
                ].map((opt) => {
                  const isSelected = selectedAnswer === opt.id;
                  const isCorrect = opt.id === 'B';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedAnswer(opt.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                        isSelected
                          ? 'border-[#2563eb] bg-[#2563eb]/10 font-semibold'
                          : `${c.canvas} ${c.border} ${c.textMuted} ${c.hoverTextPrimary} ${c.surfaceHover}`
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#2563eb] text-white'
                            : `${c.surface} ${c.textMuted} border ${c.border}`
                        }`}
                      >
                        {opt.id}
                      </span>
                      <span className={`${compact ? 'text-xs' : 'text-sm'} leading-snug flex-1 ${isSelected ? c.textPrimary : ''}`}>
                        {opt.text}
                      </span>
                      {isSelected && isCorrect && (
                        <CheckCircle2 className={`w-4 h-4 ${c.successText} shrink-0`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Palet Nomor CAT + Bottom Controls */}
            <div className={`rounded-xl border ${c.border} ${c.surface} p-3.5 sm:p-4 space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs font-bold ${c.textPrimary}`}>Palet Nomor CAT:</span>
                <div className={`flex items-center gap-3 text-[11px] font-medium ${c.textMuted}`}>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#059669]" />
                    Dijawab
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
                    Ragu
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
                    Aktif
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-10 gap-1.5">
                {Array.from({ length: 20 }, (_, idx) => {
                  const num = idx + 1;
                  let tileCls = `${c.canvas} ${c.textMuted} border ${c.border}`;
                  if (num <= 11) tileCls = 'bg-[#059669] text-white border-[#059669]';
                  else if (num === 12 || num === 13) tileCls = 'bg-[#f59e0b] text-white border-[#f59e0b]';
                  else if (num === 14) tileCls = 'bg-[#2563eb] text-white border-[#1d4ed8] shadow-sm';
                  return (
                    <span
                      key={num}
                      className={`h-7 rounded-md text-[11px] font-bold tabular-nums flex items-center justify-center border ${tileCls}`}
                    >
                      {num}
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#f59e0b] text-[#d97706] dark:text-[#fbbf24]">
                  Ragu-ragu
                </span>
                <span className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#059669] text-white">
                  Simpan &amp; Lanjutkan
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
