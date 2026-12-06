export type ColorMode = 'light' | 'dark';
export type HeroVariant = 'soft-pastel' | 'dusty-pastel';

export interface ModeTokens {
  canvas: string;
  surface: string;
  surfaceHover: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  heroFrom: string;
  heroVia: string;
  heroTo: string;
  heroBorder: string;
  heroText: string;
  heroMuted: string;
  heroBtnBg: string;
  heroBtnText: string;
  heroGhostBg: string;
  heroGhostBorder: string;
  heroGhostText: string;
  accentPrimary: string;
  accentInk: string;
  accentSecondary: string;
  accentSuccess: string;
  accentInfo: string;
}

export interface HeroGradientSet {
  heroFrom: string;
  heroVia: string;
  heroTo: string;
  heroBorder: string;
  heroText: string;
  heroMuted: string;
  heroBtnBg: string;
  heroBtnText: string;
  heroGhostBg: string;
  heroGhostBorder: string;
  heroGhostText: string;
}

export interface DualModePastelTheme {
  id: string;
  name: string;
  paletteLabel: string;
  tagline: string;
  description: string;
  recommended?: boolean;
  light: ModeTokens;
  dark: ModeTokens;
  dustyHero: {
    light: HeroGradientSet;
    dark: HeroGradientSet;
  };
}

export const DUAL_PASTEL_THEMES: DualModePastelTheme[] = [
  {
    id: 'periwinkle-cloud',
    name: 'Periwinkle Cloud',
    paletteLabel: 'Sky Blue → Periwinkle → Soft Lilac',
    tagline: 'Paling seimbang untuk Light & Dark Mode',
    description:
      'Versi pastel lembut dari nuansa biru-ungu Road to NIP. Di Light Mode terasa bersih dan segar; di Dark Mode gradasinya sedikit diredupkan agar tetap pastel tapi tidak menyilaukan.',
    recommended: true,
    light: {
      canvas: '#F6F7FC',
      surface: '#FFFFFF',
      surfaceHover: '#EFF2FA',
      border: '#E2E7F4',
      textPrimary: '#1E243B',
      textMuted: '#5B6482',
      heroFrom: '#CFE0FF',
      heroVia: '#DED5FF',
      heroTo: '#EED8FA',
      heroBorder: '#C7CEF2',
      heroText: '#1D2240',
      heroMuted: '#3E466B',
      heroBtnBg: '#1F2544',
      heroBtnText: '#F8F9FF',
      heroGhostBg: 'rgba(255,255,255,0.68)',
      heroGhostBorder: 'rgba(31,37,68,0.14)',
      heroGhostText: '#232949',
      accentPrimary: '#5A67D8',
      accentInk: '#FFFFFF',
      accentSecondary: '#C87D2F',
      accentSuccess: '#2F8566',
      accentInfo: '#3574B8',
    },
    dark: {
      canvas: '#1D2131',
      surface: '#262B3F',
      surfaceHover: '#30364F',
      border: '#39405C',
      textPrimary: '#E8ECF8',
      textMuted: '#A5B0CE',
      heroFrom: '#99B2EE',
      heroVia: '#B1A4E8',
      heroTo: '#CDA6DF',
      heroBorder: '#B7BBE8',
      heroText: '#161A2E',
      heroMuted: '#2B3152',
      heroBtnBg: '#191D32',
      heroBtnText: '#F0F3FF',
      heroGhostBg: 'rgba(25,29,50,0.12)',
      heroGhostBorder: 'rgba(25,29,50,0.22)',
      heroGhostText: '#191D32',
      accentPrimary: '#B0BCF8',
      accentInk: '#181C2E',
      accentSecondary: '#F2C18D',
      accentSuccess: '#9CD6B5',
      accentInfo: '#96CCF0',
    },
    dustyHero: {
      light: {
        heroFrom: '#5C72BD',
        heroVia: '#756DBB',
        heroTo: '#946DB5',
        heroBorder: '#7B74BE',
        heroText: '#FAF9FF',
        heroMuted: '#E9E6FA',
        heroBtnBg: '#FFFFFF',
        heroBtnText: '#3A4680',
        heroGhostBg: 'rgba(255,255,255,0.16)',
        heroGhostBorder: 'rgba(255,255,255,0.28)',
        heroGhostText: '#FFFFFF',
      },
      dark: {
        heroFrom: '#485A99',
        heroVia: '#5C5499',
        heroTo: '#745694',
        heroBorder: '#6964A3',
        heroText: '#F4F5FC',
        heroMuted: '#D8DCF2',
        heroBtnBg: '#E6E9FA',
        heroBtnText: '#1E2440',
        heroGhostBg: 'rgba(255,255,255,0.12)',
        heroGhostBorder: 'rgba(255,255,255,0.22)',
        heroGhostText: '#F4F5FC',
      },
    },
  },
  {
    id: 'matcha-breeze',
    name: 'Matcha Breeze',
    paletteLabel: 'Soft Mint → Pastel Sage → Dew Cream',
    tagline: 'Paling adem di mata untuk baca materi lama',
    description:
      'Gradasi hijau mint ke sage pastel yang menenangkan saraf mata. Sangat ideal untuk membaca materi TWK dan soal panjang baik siang (Light) maupun malam (Dark).',
    light: {
      canvas: '#F5F9F7',
      surface: '#FFFFFF',
      surfaceHover: '#EDF4F0',
      border: '#DCE9E2',
      textPrimary: '#1A2C25',
      textMuted: '#526B61',
      heroFrom: '#C6EFE0',
      heroVia: '#D4F0D3',
      heroTo: '#E9F2CE',
      heroBorder: '#BBE0CD',
      heroText: '#162B22',
      heroMuted: '#345245',
      heroBtnBg: '#193127',
      heroBtnText: '#F4FBF7',
      heroGhostBg: 'rgba(255,255,255,0.68)',
      heroGhostBorder: 'rgba(25,49,39,0.15)',
      heroGhostText: '#1B3329',
      accentPrimary: '#2F8267',
      accentInk: '#FFFFFF',
      accentSecondary: '#B87A2B',
      accentSuccess: '#2E7D5B',
      accentInfo: '#2F798F',
    },
    dark: {
      canvas: '#1D2422',
      surface: '#262F2C',
      surfaceHover: '#303B37',
      border: '#3B4843',
      textPrimary: '#E8F0EC',
      textMuted: '#A1B5AC',
      heroFrom: '#8EC9B4',
      heroVia: '#9FCC9F',
      heroTo: '#BDCC9A',
      heroBorder: '#A4CFAF',
      heroText: '#13241D',
      heroMuted: '#243D33',
      heroBtnBg: '#172A22',
      heroBtnText: '#EDF7F2',
      heroGhostBg: 'rgba(23,42,34,0.12)',
      heroGhostBorder: 'rgba(23,42,34,0.22)',
      heroGhostText: '#172A22',
      accentPrimary: '#A3D9BE',
      accentInk: '#15221C',
      accentSecondary: '#ECC98D',
      accentSuccess: '#99D5B7',
      accentInfo: '#93CED6',
    },
    dustyHero: {
      light: {
        heroFrom: '#3E826E',
        heroVia: '#52876C',
        heroTo: '#718A63',
        heroBorder: '#5C8F77',
        heroText: '#F7FCF9',
        heroMuted: '#E0F2E9',
        heroBtnBg: '#FFFFFF',
        heroBtnText: '#235243',
        heroGhostBg: 'rgba(255,255,255,0.16)',
        heroGhostBorder: 'rgba(255,255,255,0.28)',
        heroGhostText: '#FFFFFF',
      },
      dark: {
        heroFrom: '#336B5B',
        heroVia: '#446F5A',
        heroTo: '#5A7050',
        heroBorder: '#527C68',
        heroText: '#F2FAF6',
        heroMuted: '#D4E8DD',
        heroBtnBg: '#E3F3EB',
        heroBtnText: '#172E25',
        heroGhostBg: 'rgba(255,255,255,0.12)',
        heroGhostBorder: 'rgba(255,255,255,0.22)',
        heroGhostText: '#F2FAF6',
      },
    },
  },
  {
    id: 'sunset-peach',
    name: 'Sunset Peach',
    paletteLabel: 'Soft Peach → Rose Milk → Pastel Iris',
    tagline: 'Hangat, ramah, dan bikin semangat belajar',
    description:
      'Gradasi peach hangat ke lavender lembut yang terasa bersahabat seperti buku catatan estetik. Mengurangi kesan kaku saat mengerjakan target soal harian.',
    light: {
      canvas: '#FCF7F6',
      surface: '#FFFFFF',
      surfaceHover: '#F7EEEC',
      border: '#EFE0DD',
      textPrimary: '#2C2026',
      textMuted: '#735E67',
      heroFrom: '#FAD8C8',
      heroVia: '#F7D2E0',
      heroTo: '#E4D4F7',
      heroBorder: '#EBC8D4',
      heroText: '#2C1D28',
      heroMuted: '#593F51',
      heroBtnBg: '#301F2B',
      heroBtnText: '#FFF8F6',
      heroGhostBg: 'rgba(255,255,255,0.68)',
      heroGhostBorder: 'rgba(48,31,43,0.15)',
      heroGhostText: '#301F2B',
      accentPrimary: '#BD5D6A',
      accentInk: '#FFFFFF',
      accentSecondary: '#B8742D',
      accentSuccess: '#378265',
      accentInfo: '#5A6EB8',
    },
    dark: {
      canvas: '#241F24',
      surface: '#2F2830',
      surfaceHover: '#3A323B',
      border: '#4A3F4B',
      textPrimary: '#F2EAEF',
      textMuted: '#BDAEB8',
      heroFrom: '#DFAA96',
      heroVia: '#DAA0B8',
      heroTo: '#C1A6DB',
      heroBorder: '#D4A8BC',
      heroText: '#221720',
      heroMuted: '#3E2B3A',
      heroBtnBg: '#261A24',
      heroBtnText: '#FBF3F6',
      heroGhostBg: 'rgba(38,26,36,0.12)',
      heroGhostBorder: 'rgba(38,26,36,0.22)',
      heroGhostText: '#261A24',
      accentPrimary: '#F0B6AC',
      accentInk: '#24191D',
      accentSecondary: '#EECA90',
      accentSuccess: '#A6D4B2',
      accentInfo: '#B9B8EE',
    },
    dustyHero: {
      light: {
        heroFrom: '#B86A66',
        heroVia: '#A86485',
        heroTo: '#856BA8',
        heroBorder: '#B07491',
        heroText: '#FFF9FA',
        heroMuted: '#F7E4EC',
        heroBtnBg: '#FFFFFF',
        heroBtnText: '#5C2F45',
        heroGhostBg: 'rgba(255,255,255,0.16)',
        heroGhostBorder: 'rgba(255,255,255,0.28)',
        heroGhostText: '#FFFFFF',
      },
      dark: {
        heroFrom: '#945452',
        heroVia: '#874F6B',
        heroTo: '#6B558A',
        heroBorder: '#8D5F76',
        heroText: '#FCF5F7',
        heroMuted: '#EBD6E0',
        heroBtnBg: '#F7E7ED',
        heroBtnText: '#2A1922',
        heroGhostBg: 'rgba(255,255,255,0.12)',
        heroGhostBorder: 'rgba(255,255,255,0.22)',
        heroGhostText: '#FCF5F7',
      },
    },
  },
  {
    id: 'cotton-sky',
    name: 'Cotton Sky',
    paletteLabel: 'Baby Blue → Ice Aqua → Soft Mint',
    tagline: 'Rapi, fokus, dan jernih untuk simulasi CAT',
    description:
      'Nuansa biru langit pucat ke aqua pastel yang memberi kesan bersih dan fokus. Cocok untuk tampilan penuh angka, timer ujian, dan progres harian.',
    light: {
      canvas: '#F5F9FC',
      surface: '#FFFFFF',
      surfaceHover: '#ECF4FA',
      border: '#DCE8F2',
      textPrimary: '#18293B',
      textMuted: '#536A80',
      heroFrom: '#C7E5FA',
      heroVia: '#CCEFF2',
      heroTo: '#D3F2E5',
      heroBorder: '#B8DFEB',
      heroText: '#142738',
      heroMuted: '#335069',
      heroBtnBg: '#162B3D',
      heroBtnText: '#F4FAFF',
      heroGhostBg: 'rgba(255,255,255,0.68)',
      heroGhostBorder: 'rgba(22,43,61,0.15)',
      heroGhostText: '#162B3D',
      accentPrimary: '#2D76A8',
      accentInk: '#FFFFFF',
      accentSecondary: '#BF7C2C',
      accentSuccess: '#2A856F',
      accentInfo: '#2D76A8',
    },
    dark: {
      canvas: '#1B232E',
      surface: '#242F3D',
      surfaceHover: '#2E3B4D',
      border: '#3A4A5E',
      textPrimary: '#E7F0F7',
      textMuted: '#9FB3C7',
      heroFrom: '#8EC1E4',
      heroVia: '#8FCFD6',
      heroTo: '#9AD4BE',
      heroBorder: '#A0CFD9',
      heroText: '#12212E',
      heroMuted: '#223A4E',
      heroBtnBg: '#142433',
      heroBtnText: '#EDF6FC',
      heroGhostBg: 'rgba(20,36,51,0.12)',
      heroGhostBorder: 'rgba(20,36,51,0.22)',
      heroGhostText: '#142433',
      accentPrimary: '#95CBEA',
      accentInk: '#14202B',
      accentSecondary: '#EFC98E',
      accentSuccess: '#94D6BD',
      accentInfo: '#95CBEA',
    },
    dustyHero: {
      light: {
        heroFrom: '#427BA6',
        heroVia: '#3F8696',
        heroTo: '#4A8C7D',
        heroBorder: '#5792A1',
        heroText: '#F7FBFF',
        heroMuted: '#E0F1F7',
        heroBtnBg: '#FFFFFF',
        heroBtnText: '#1E4C6B',
        heroGhostBg: 'rgba(255,255,255,0.16)',
        heroGhostBorder: 'rgba(255,255,255,0.28)',
        heroGhostText: '#FFFFFF',
      },
      dark: {
        heroFrom: '#346387',
        heroVia: '#326D7A',
        heroTo: '#3A7266',
        heroBorder: '#497B87',
        heroText: '#F2F9FC',
        heroMuted: '#D4E8F0',
        heroBtnBg: '#E4F2F8',
        heroBtnText: '#152A3B',
        heroGhostBg: 'rgba(255,255,255,0.12)',
        heroGhostBorder: 'rgba(255,255,255,0.22)',
        heroGhostText: '#F2F9FC',
      },
    },
  },
  {
    id: 'berry-milk',
    name: 'Berry Milk',
    paletteLabel: 'Blush Rose → Soft Orchid → Warm Cream',
    tagline: 'Manis, lembut, dan modern tanpa berlebihan',
    description:
      'Sentuhan dusty pink, orchid pastel, dan krem hangat. Memberi karakter personal yang kuat tapi tetap netral dan mudah dibaca di dua mode.',
    light: {
      canvas: '#FAF7FA',
      surface: '#FFFFFF',
      surfaceHover: '#F5EEF5',
      border: '#EADEE9',
      textPrimary: '#2A1E2E',
      textMuted: '#6F5D75',
      heroFrom: '#F5D2E3',
      heroVia: '#E6D4F6',
      heroTo: '#F5E3D4',
      heroBorder: '#E5C6DC',
      heroText: '#2A1C2E',
      heroMuted: '#543C5C',
      heroBtnBg: '#2D1E32',
      heroBtnText: '#FDF7FC',
      heroGhostBg: 'rgba(255,255,255,0.68)',
      heroGhostBorder: 'rgba(45,30,50,0.15)',
      heroGhostText: '#2D1E32',
      accentPrimary: '#9F5888',
      accentInk: '#FFFFFF',
      accentSecondary: '#B87735',
      accentSuccess: '#3B8269',
      accentInfo: '#6B6AB8',
    },
    dark: {
      canvas: '#231E26',
      surface: '#2E2733',
      surfaceHover: '#393140',
      border: '#493F52',
      textPrimary: '#F0E9F3',
      textMuted: '#B8ABC0',
      heroFrom: '#D6A1BA',
      heroVia: '#C1A4DA',
      heroTo: '#D9BAA2',
      heroBorder: '#CEA6C4',
      heroText: '#211624',
      heroMuted: '#3E2B44',
      heroBtnBg: '#241828',
      heroBtnText: '#FAF3FC',
      heroGhostBg: 'rgba(36,24,40,0.12)',
      heroGhostBorder: 'rgba(36,24,40,0.22)',
      heroGhostText: '#241828',
      accentPrimary: '#E3ACCE',
      accentInk: '#221724',
      accentSecondary: '#ECCA94',
      accentSuccess: '#A3D4B8',
      accentInfo: '#BDB4EC',
    },
    dustyHero: {
      light: {
        heroFrom: '#A86285',
        heroVia: '#8B68A8',
        heroTo: '#A87C63',
        heroBorder: '#A37198',
        heroText: '#FFF9FD',
        heroMuted: '#F5E4F0',
        heroBtnBg: '#FFFFFF',
        heroBtnText: '#542D4C',
        heroGhostBg: 'rgba(255,255,255,0.16)',
        heroGhostBorder: 'rgba(255,255,255,0.28)',
        heroGhostText: '#FFFFFF',
      },
      dark: {
        heroFrom: '#874D6B',
        heroVia: '#70538A',
        heroTo: '#87634E',
        heroBorder: '#845B7A',
        heroText: '#FBF5FA',
        heroMuted: '#E9D6E5',
        heroBtnBg: '#F5E6F1',
        heroBtnText: '#261724',
        heroGhostBg: 'rgba(255,255,255,0.12)',
        heroGhostBorder: 'rgba(255,255,255,0.22)',
        heroGhostText: '#FBF5FA',
      },
    },
  },
];

export function resolveModeTokens(
  theme: DualModePastelTheme,
  mode: ColorMode,
  heroVariant: HeroVariant
): ModeTokens {
  const base = theme[mode];
  if (heroVariant === 'soft-pastel') {
    return base;
  }
  return {
    ...base,
    ...theme.dustyHero[mode],
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getWcagStatus(ratio: number): {
  grade: string;
  passing: boolean;
} {
  if (ratio >= 7) return { grade: 'AAA', passing: true };
  if (ratio >= 4.5) return { grade: 'AA', passing: true };
  if (ratio >= 3) return { grade: 'AA Large', passing: true };
  return { grade: 'Rendah', passing: false };
}

export function generateDualCss(
  theme: DualModePastelTheme,
  heroVariant: HeroVariant
): string {
  const light = resolveModeTokens(theme, 'light', heroVariant);
  const dark = resolveModeTokens(theme, 'dark', heroVariant);
  const slug = theme.id;

  return `/* ${theme.name} (${heroVariant === 'soft-pastel' ? 'Pastel Cerah' : 'Dusty Pastel'}) — Light & Dark Balanced */
:root[data-theme="${slug}"] {
  --bg-canvas: ${light.canvas};
  --bg-surface: ${light.surface};
  --border-subtle: ${light.border};
  --text-primary: ${light.textPrimary};
  --text-muted: ${light.textMuted};

  --hero-gradient: linear-gradient(135deg, ${light.heroFrom} 0%, ${light.heroVia} 50%, ${light.heroTo} 100%);
  --hero-text: ${light.heroText};
  --hero-muted: ${light.heroMuted};
  --hero-btn-bg: ${light.heroBtnBg};
  --hero-btn-text: ${light.heroBtnText};

  --accent-primary: ${light.accentPrimary};
  --accent-ink: ${light.accentInk};
  --accent-warm: ${light.accentSecondary};
  --accent-success: ${light.accentSuccess};
  --accent-info: ${light.accentInfo};
}

:root[data-theme="${slug}"].dark {
  --bg-canvas: ${dark.canvas};
  --bg-surface: ${dark.surface};
  --border-subtle: ${dark.border};
  --text-primary: ${dark.textPrimary};
  --text-muted: ${dark.textMuted};

  --hero-gradient: linear-gradient(135deg, ${dark.heroFrom} 0%, ${dark.heroVia} 50%, ${dark.heroTo} 100%);
  --hero-text: ${dark.heroText};
  --hero-muted: ${dark.heroMuted};
  --hero-btn-bg: ${dark.heroBtnBg};
  --hero-btn-text: ${dark.heroBtnText};

  --accent-primary: ${dark.accentPrimary};
  --accent-ink: ${dark.accentInk};
  --accent-warm: ${dark.accentSecondary};
  --accent-success: ${dark.accentSuccess};
  --accent-info: ${dark.accentInfo};
}`;
}

export function generateDualTailwind(
  theme: DualModePastelTheme,
  heroVariant: HeroVariant
): string {
  const light = resolveModeTokens(theme, 'light', heroVariant);
  const dark = resolveModeTokens(theme, 'dark', heroVariant);

  return `/* ${theme.name} — Tailwind v4 Dual Mode Setup */
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

/* Light Hero Gradient: from-[${light.heroFrom}] via-[${light.heroVia}] to-[${light.heroTo}] */
/* Dark Hero Gradient:  from-[${dark.heroFrom}] via-[${dark.heroVia}] to-[${dark.heroTo}] */

@theme {
  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-border-subtle: var(--border-subtle);
  --color-ink: var(--text-primary);
  --color-ink-muted: var(--text-muted);
  --color-accent: var(--accent-primary);
  --color-accent-ink: var(--accent-ink);
  --color-warm: var(--accent-warm);
  --color-success: var(--accent-success);
  --color-info: var(--accent-info);
}`;
}

export function generateDualJson(
  theme: DualModePastelTheme,
  heroVariant: HeroVariant
): string {
  return JSON.stringify(
    {
      theme: theme.name,
      heroVariant,
      light: resolveModeTokens(theme, 'light', heroVariant),
      dark: resolveModeTokens(theme, 'dark', heroVariant),
    },
    null,
    2
  );
}
