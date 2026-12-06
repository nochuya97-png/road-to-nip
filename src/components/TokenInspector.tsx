import { useState } from 'react';
import { Check, Copy, Moon, Sun } from 'lucide-react';
import {
  generateDualCss,
  generateDualJson,
  generateDualTailwind,
  getContrastRatio,
  getWcagStatus,
  resolveModeTokens,
  type DualModePastelTheme,
  type HeroVariant,
} from '../data/themes';

interface TokenInspectorProps {
  theme: DualModePastelTheme;
  heroVariant: HeroVariant;
}

type ExportFormat = 'css' | 'tailwind' | 'json';

export function TokenInspector({ theme, heroVariant }: TokenInspectorProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('css');
  const [copiedCode, setCopiedCode] = useState(false);

  const light = resolveModeTokens(theme, 'light', heroVariant);
  const dark = resolveModeTokens(theme, 'dark', heroVariant);

  const pairedSwatches = [
    {
      key: 'hero',
      label: 'Gradasi Hero',
      lightHex: `${light.heroFrom} → ${light.heroTo}`,
      darkHex: `${dark.heroFrom} → ${dark.heroTo}`,
      copyLight: `linear-gradient(135deg, ${light.heroFrom}, ${light.heroVia}, ${light.heroTo})`,
      copyDark: `linear-gradient(135deg, ${dark.heroFrom}, ${dark.heroVia}, ${dark.heroTo})`,
      lightClass: 'swatch-hero-lt',
      darkClass: 'swatch-hero-dk',
    },
    {
      key: 'canvas',
      label: 'Latar Canvas',
      lightHex: light.canvas,
      darkHex: dark.canvas,
      copyLight: light.canvas,
      copyDark: dark.canvas,
      lightClass: 'bg-[var(--lt-canvas)]',
      darkClass: 'bg-[var(--dk-canvas)]',
    },
    {
      key: 'surface',
      label: 'Kartu Surface',
      lightHex: light.surface,
      darkHex: dark.surface,
      copyLight: light.surface,
      copyDark: dark.surface,
      lightClass: 'bg-[var(--lt-surface)]',
      darkClass: 'bg-[var(--dk-surface)]',
    },
    {
      key: 'textPrimary',
      label: 'Teks Utama',
      lightHex: light.textPrimary,
      darkHex: dark.textPrimary,
      copyLight: light.textPrimary,
      copyDark: dark.textPrimary,
      lightClass: 'bg-[var(--lt-text-primary)]',
      darkClass: 'bg-[var(--dk-text-primary)]',
    },
    {
      key: 'accentPrimary',
      label: 'Aksen Utama',
      lightHex: light.accentPrimary,
      darkHex: dark.accentPrimary,
      copyLight: light.accentPrimary,
      copyDark: dark.accentPrimary,
      lightClass: 'bg-[var(--lt-accent-primary)]',
      darkClass: 'bg-[var(--dk-accent-primary)]',
    },
    {
      key: 'accentSuccess',
      label: 'Progres & Sukses',
      lightHex: light.accentSuccess,
      darkHex: dark.accentSuccess,
      copyLight: light.accentSuccess,
      copyDark: dark.accentSuccess,
      lightClass: 'bg-[var(--lt-accent-success)]',
      darkClass: 'bg-[var(--dk-accent-success)]',
    },
  ];

  const contrastRows = [
    {
      label: 'Judul Hero di atas Gradasi',
      lightRatio: getContrastRatio(light.heroText, light.heroVia),
      darkRatio: getContrastRatio(dark.heroText, dark.heroVia),
    },
    {
      label: 'Teks Utama di atas Canvas',
      lightRatio: getContrastRatio(light.textPrimary, light.canvas),
      darkRatio: getContrastRatio(dark.textPrimary, dark.canvas),
    },
    {
      label: 'Teks Sekunder di atas Card',
      lightRatio: getContrastRatio(light.textMuted, light.surface),
      darkRatio: getContrastRatio(dark.textMuted, dark.surface),
    },
    {
      label: 'Tombol Utama di atas Hero',
      lightRatio: getContrastRatio(light.heroBtnText, light.heroBtnBg),
      darkRatio: getContrastRatio(dark.heroBtnText, dark.heroBtnBg),
    },
    {
      label: 'Tab Aktif di atas Aksen',
      lightRatio: getContrastRatio(light.accentInk, light.accentPrimary),
      darkRatio: getContrastRatio(dark.accentInk, dark.accentPrimary),
    },
  ];

  const codeString =
    exportFormat === 'css'
      ? generateDualCss(theme, heroVariant)
      : exportFormat === 'tailwind'
        ? generateDualTailwind(theme, heroVariant)
        : generateDualJson(theme, heroVariant);

  const handleCopyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeString);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <section id="tokens" className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--app-text)]">
            Token Pasangan Light & Dark Mode
          </h2>
          <p className="text-sm text-[var(--app-muted)] mt-1">
            Setiap warna dipasangkan otomatis antara mode terang dan gelap agar kontras tetap aman saat pengguna menekan tombol switch mode.
          </p>
        </div>
        <span className="text-xs font-mono text-[var(--app-muted)]">
          Tema: {theme.name}
        </span>
      </div>

      {/* Paired Swatches Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {pairedSwatches.map((sw) => (
          <div
            key={sw.key}
            className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 space-y-3 theme-surface-transition"
          >
            <div className="text-xs font-semibold text-[var(--app-text)]">{sw.label}</div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Light swatch */}
              <button
                type="button"
                onClick={() => handleCopyValue(`${sw.key}-light`, sw.copyLight)}
                className="group text-left space-y-1.5 cursor-pointer"
              >
                <div
                  className={`h-10 w-full rounded-lg border border-black/10 transition-transform duration-300 ease-out group-hover:scale-[1.02] ${sw.lightClass}`}
                />
                <div className="flex items-center justify-between gap-1 text-xs text-[var(--app-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Sun className="w-3 h-3" />
                    Light
                  </span>
                  {copiedKey === `${sw.key}-light` ? (
                    <Check className="w-3 h-3 text-[var(--app-success)]" />
                  ) : (
                    <Copy className="w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity" />
                  )}
                </div>
                <div className="text-xs font-mono text-[var(--app-text)] truncate tabular-nums">
                  {copiedKey === `${sw.key}-light` ? 'Disalin!' : sw.lightHex}
                </div>
              </button>

              {/* Dark swatch */}
              <button
                type="button"
                onClick={() => handleCopyValue(`${sw.key}-dark`, sw.copyDark)}
                className="group text-left space-y-1.5 cursor-pointer"
              >
                <div
                  className={`h-10 w-full rounded-lg border border-white/15 transition-transform duration-300 ease-out group-hover:scale-[1.02] ${sw.darkClass}`}
                />
                <div className="flex items-center justify-between gap-1 text-xs text-[var(--app-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Moon className="w-3 h-3" />
                    Dark
                  </span>
                  {copiedKey === `${sw.key}-dark` ? (
                    <Check className="w-3 h-3 text-[var(--app-success)]" />
                  ) : (
                    <Copy className="w-3 h-3 opacity-50 group-hover:opacity-100" />
                  )}
                </div>
                <div className="text-xs font-mono text-[var(--app-text)] truncate tabular-nums">
                  {copiedKey === `${sw.key}-dark` ? 'Disalin!' : sw.darkHex}
                </div>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Dual-Mode WCAG Contrast Audit + Code Export */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 flex flex-col justify-between theme-surface-transition">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--app-border)]">
              <h3 className="text-sm font-semibold text-[var(--app-text)]">
                Audit Kontras Dua Mode (WCAG 2.1)
              </h3>
              <span className="text-xs text-[var(--app-muted)]">Min. 4.5 : 1</span>
            </div>

            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--app-border)] text-xs text-[var(--app-muted)]">
                    <th className="py-2 font-medium">Elemen</th>
                    <th className="py-2 font-medium text-right">Light Mode</th>
                    <th className="py-2 font-medium text-right">Dark Mode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--app-border)]">
                  {contrastRows.map((row) => {
                    const lStatus = getWcagStatus(row.lightRatio);
                    const dStatus = getWcagStatus(row.darkRatio);
                    return (
                      <tr key={row.label}>
                        <td className="py-3 text-sm text-[var(--app-text)] pr-3">
                          {row.label}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap tabular-nums">
                          <span className="text-xs font-mono font-semibold text-[var(--app-text)]">
                            {row.lightRatio.toFixed(1)}:1
                          </span>
                          <span
                            className={`ml-1.5 text-xs ${
                              lStatus.passing
                                ? 'text-[var(--app-success)]'
                                : 'text-[var(--app-warm)]'
                            }`}
                          >
                            {lStatus.grade}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap tabular-nums pl-3">
                          <span className="text-xs font-mono font-semibold text-[var(--app-text)]">
                            {row.darkRatio.toFixed(1)}:1
                          </span>
                          <span
                            className={`ml-1.5 text-xs ${
                              dStatus.passing
                                ? 'text-[var(--app-success)]'
                                : 'text-[var(--app-warm)]'
                            }`}
                          >
                            {dStatus.grade}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs text-[var(--app-muted)] pt-3 mt-3 border-t border-[var(--app-border)] leading-relaxed">
            Kunci keseimbangannya: di Light Mode gradasi pastel berada di lightness ~85–90%,
            sedangkan di Dark Mode turun ke ~68–75% dengan teks gelap pekat sehingga tetap
            terasa pastel cerah tanpa menyilaukan mata.
          </p>
        </div>

        {/* Code Exporter */}
        <div className="lg:col-span-6 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 flex flex-col theme-surface-transition">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--app-border)]">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--app-canvas)] border border-[var(--app-border)] theme-surface-transition">
              {(
                [
                  { id: 'css', label: 'CSS Light + Dark' },
                  { id: 'tailwind', label: 'Tailwind v4' },
                  { id: 'json', label: 'JSON' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExportFormat(tab.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all duration-300 ease-out cursor-pointer whitespace-nowrap ${
                    exportFormat === tab.id
                      ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] shadow-sm'
                      : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:opacity-90 transition-all duration-300 ease-out cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? 'Kode Disalin' : 'Salin Kode'}
            </button>
          </div>

          <pre className="mt-3 p-4 rounded-lg bg-[var(--app-canvas)] border border-[var(--app-border)] text-xs font-mono text-[var(--app-text)] overflow-x-auto leading-relaxed flex-1 max-h-80 theme-surface-transition">
            <code>{codeString}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
