export const THEME_STORAGE_KEY = "avenues-theme-v4";

/**
 * Distinct rich palettes — each combination reads differently on the swatch row.
 * One brand ember option; others use sapphire, forest, burgundy, teal, indigo, olive, pearl.
 */
export const THEME_PALETTES = [
  {
    id: "institutional",
    label: "Avenues Ember",
    blurb: "Brand default — deep ink + mild logo orange",
    swatches: ["#1A1F2C", "#C56A2E", "#E8C39A", "#FFFFFF", "#0F1218"],
    tokens: {
      primary: "24 62% 48%",
      ember: "24 62% 48%",
      ring: "24 62% 48%",
      background: "0 0% 100%",
      foreground: "222 22% 14%",
      secondary: "32 20% 95%",
      muted: "220 12% 95%",
      mutedForeground: "222 10% 38%",
      border: "220 12% 88%",
      accent: "28 40% 95%",
      sidebarBackground: "222 24% 14%",
      sidebarForeground: "40 16% 96%",
      sidebarPrimary: "24 62% 48%",
      sidebarPrimaryForeground: "0 0% 100%",
      sidebarAccent: "222 18% 20%",
      sidebarAccentForeground: "40 16% 96%",
      sidebarBorder: "222 16% 22%",
      sidebarRing: "24 62% 48%",
      chart1: "24 62% 48%",
      chart4: "42 55% 58%",
    },
  },
  {
    id: "sapphire-gold",
    label: "Sapphire & Gold",
    blurb: "Rich royal blue with warm gold accents",
    swatches: ["#0B1F3A", "#C9A227", "#E8D59A", "#FFFFFF", "#06101F"],
    tokens: {
      primary: "45 70% 42%",
      ember: "45 70% 42%",
      ring: "45 70% 42%",
      background: "0 0% 100%",
      foreground: "215 40% 14%",
      secondary: "214 28% 95%",
      muted: "214 20% 95%",
      mutedForeground: "215 14% 38%",
      border: "214 16% 88%",
      accent: "45 55% 94%",
      sidebarBackground: "215 68% 14%",
      sidebarForeground: "210 30% 96%",
      sidebarPrimary: "45 70% 42%",
      sidebarPrimaryForeground: "40 40% 10%",
      sidebarAccent: "215 55% 20%",
      sidebarAccentForeground: "210 30% 96%",
      sidebarBorder: "215 48% 22%",
      sidebarRing: "45 70% 42%",
      chart1: "45 70% 42%",
      chart4: "215 55% 45%",
    },
  },
  {
    id: "forest-brass",
    label: "Forest & Brass",
    blurb: "Deep forest green with polished brass highlights",
    swatches: ["#14261A", "#A67C2E", "#D4C08A", "#FFFFFF", "#0A140E"],
    tokens: {
      primary: "40 56% 42%",
      ember: "40 56% 42%",
      ring: "40 56% 42%",
      background: "0 0% 100%",
      foreground: "150 22% 14%",
      secondary: "120 14% 95%",
      muted: "140 10% 95%",
      mutedForeground: "150 10% 38%",
      border: "140 10% 88%",
      accent: "40 40% 94%",
      sidebarBackground: "150 30% 12%",
      sidebarForeground: "90 20% 96%",
      sidebarPrimary: "40 56% 42%",
      sidebarPrimaryForeground: "0 0% 100%",
      sidebarAccent: "150 24% 18%",
      sidebarAccentForeground: "90 20% 96%",
      sidebarBorder: "150 20% 20%",
      sidebarRing: "40 56% 42%",
      chart1: "40 56% 42%",
      chart4: "150 35% 38%",
    },
  },
  {
    id: "burgundy-seal",
    label: "Burgundy Seal",
    blurb: "Wine burgundy with soft champagne gold",
    swatches: ["#3A1520", "#C4A574", "#E8D9C0", "#FFFFFF", "#1C0A10"],
    tokens: {
      primary: "36 40% 60%",
      ember: "36 40% 60%",
      ring: "36 40% 60%",
      background: "0 0% 100%",
      foreground: "340 24% 14%",
      secondary: "30 18% 95%",
      muted: "340 10% 95%",
      mutedForeground: "340 10% 38%",
      border: "30 12% 88%",
      accent: "36 35% 94%",
      sidebarBackground: "345 42% 16%",
      sidebarForeground: "30 25% 96%",
      sidebarPrimary: "36 40% 60%",
      sidebarPrimaryForeground: "345 35% 14%",
      sidebarAccent: "345 32% 22%",
      sidebarAccentForeground: "30 25% 96%",
      sidebarBorder: "345 28% 24%",
      sidebarRing: "36 40% 60%",
      chart1: "36 40% 60%",
      chart4: "345 35% 42%",
    },
  },
  {
    id: "ocean-teal",
    label: "Ocean Teal",
    blurb: "Deep teal waters with soft coral accents",
    swatches: ["#0D2F2F", "#D4785C", "#F0C4B4", "#FFFFFF", "#071A1A"],
    tokens: {
      primary: "14 58% 58%",
      ember: "14 58% 58%",
      ring: "14 58% 58%",
      background: "0 0% 100%",
      foreground: "180 28% 14%",
      secondary: "175 16% 95%",
      muted: "175 12% 95%",
      mutedForeground: "180 10% 38%",
      border: "175 12% 88%",
      accent: "14 40% 95%",
      sidebarBackground: "180 48% 12%",
      sidebarForeground: "170 25% 96%",
      sidebarPrimary: "14 58% 58%",
      sidebarPrimaryForeground: "0 0% 100%",
      sidebarAccent: "180 36% 18%",
      sidebarAccentForeground: "170 25% 96%",
      sidebarBorder: "180 30% 20%",
      sidebarRing: "14 58% 58%",
      chart1: "14 58% 58%",
      chart4: "180 40% 36%",
    },
  },
  {
    id: "indigo-sky",
    label: "Indigo Sky",
    blurb: "Deep indigo with clear sky-blue actions",
    swatches: ["#1A1840", "#4A7AB5", "#B8CFE6", "#FFFFFF", "#0E0C24"],
    tokens: {
      primary: "210 44% 50%",
      ember: "210 44% 50%",
      ring: "210 44% 50%",
      background: "0 0% 100%",
      foreground: "235 30% 16%",
      secondary: "220 22% 95%",
      muted: "220 16% 95%",
      mutedForeground: "235 12% 40%",
      border: "220 14% 88%",
      accent: "210 40% 95%",
      sidebarBackground: "242 45% 16%",
      sidebarForeground: "220 30% 96%",
      sidebarPrimary: "210 44% 50%",
      sidebarPrimaryForeground: "0 0% 100%",
      sidebarAccent: "242 35% 24%",
      sidebarAccentForeground: "220 30% 96%",
      sidebarBorder: "242 30% 26%",
      sidebarRing: "210 44% 50%",
      chart1: "210 44% 50%",
      chart4: "242 40% 48%",
    },
  },
  {
    id: "olive-copper",
    label: "Olive & Copper",
    blurb: "Earthy olive sidebar with rich copper CTAs",
    swatches: ["#2A2E1C", "#B87333", "#E2C29A", "#FFFFFF", "#14160E"],
    tokens: {
      primary: "26 56% 46%",
      ember: "26 56% 46%",
      ring: "26 56% 46%",
      background: "0 0% 100%",
      foreground: "70 16% 14%",
      secondary: "50 14% 95%",
      muted: "60 10% 95%",
      mutedForeground: "70 8% 38%",
      border: "50 10% 88%",
      accent: "26 35% 94%",
      sidebarBackground: "70 22% 14%",
      sidebarForeground: "50 20% 96%",
      sidebarPrimary: "26 56% 46%",
      sidebarPrimaryForeground: "0 0% 100%",
      sidebarAccent: "70 16% 20%",
      sidebarAccentForeground: "50 20% 96%",
      sidebarBorder: "70 14% 22%",
      sidebarRing: "26 56% 46%",
      chart1: "26 56% 46%",
      chart4: "70 25% 36%",
    },
  },
  {
    id: "pearl-navy",
    label: "Pearl & Navy",
    blurb: "Light pearl sidebar with deep navy accents — airy and official",
    swatches: ["#F3F5F8", "#1E3A5F", "#7BA3C9", "#FFFFFF", "#121820"],
    tokens: {
      primary: "212 52% 28%",
      ember: "212 52% 28%",
      ring: "212 52% 28%",
      background: "0 0% 100%",
      foreground: "215 30% 14%",
      secondary: "210 22% 94%",
      muted: "210 16% 94%",
      mutedForeground: "215 12% 38%",
      border: "210 14% 86%",
      accent: "212 35% 94%",
      sidebarBackground: "210 25% 96%",
      sidebarForeground: "215 30% 16%",
      sidebarPrimary: "212 52% 28%",
      sidebarPrimaryForeground: "0 0% 100%",
      sidebarAccent: "210 20% 90%",
      sidebarAccentForeground: "215 30% 16%",
      sidebarBorder: "210 14% 86%",
      sidebarRing: "212 52% 28%",
      chart1: "212 52% 28%",
      chart4: "200 40% 50%",
    },
  },
] as const;

/** All catalogue fonts are sans-serif stacks for UI / reports. */
export const THEME_FONTS = [
  {
    id: "public-sans",
    label: "Public Sans",
    style: "Sans-serif",
    blurb: "USWDS government standard — highly professional",
    heading: '"Public Sans", "Inter", ui-sans-serif, system-ui, sans-serif',
    body: '"Public Sans", "Inter", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "source-sans",
    label: "Source Sans 3",
    style: "Sans-serif",
    blurb: "Adobe Source Sans — clear for long reading",
    heading: '"Source Sans 3", "Inter", ui-sans-serif, system-ui, sans-serif',
    body: '"Source Sans 3", "Inter", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "ibm-plex",
    label: "IBM Plex Sans",
    style: "Sans-serif",
    blurb: "Enterprise / institutional UI type",
    heading: '"IBM Plex Sans", "Inter", ui-sans-serif, system-ui, sans-serif',
    body: '"IBM Plex Sans", "Inter", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "noto-sans",
    label: "Noto Sans",
    style: "Sans-serif",
    blurb: "Excellent multilingual coverage for India programmes",
    heading: '"Noto Sans", "Inter", ui-sans-serif, system-ui, sans-serif',
    body: '"Noto Sans", "Inter", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "libre-franklin",
    label: "Libre Franklin",
    style: "Sans-serif",
    blurb: "Classic Franklin Gothic feel — formal reports",
    heading: '"Libre Franklin", "Inter", ui-sans-serif, system-ui, sans-serif',
    body: '"Libre Franklin", "Inter", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "inter",
    label: "Inter",
    style: "Sans-serif",
    blurb: "Clean product default",
    heading: '"Inter Tight", "Inter", ui-sans-serif, system-ui, sans-serif',
    body: '"Inter", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: "jakarta",
    label: "Plus Jakarta Sans",
    style: "Sans-serif",
    blurb: "Modern and friendly for student screens",
    heading: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    body: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
] as const;

export const THEME_FONT_SIZES = [
  { id: "compact", label: "Compact", blurb: "Standard balanced size", defaultPx: 15.5 },
  { id: "comfortable", label: "Comfortable", blurb: "Larger readable default", defaultPx: 17 },
  { id: "large", label: "Large", blurb: "Maximum reading clarity", defaultPx: 18.5 },
] as const;

export type ThemePaletteId = (typeof THEME_PALETTES)[number]["id"];
export type ThemeFontId = (typeof THEME_FONTS)[number]["id"];
export type ThemeFontSizeId = (typeof THEME_FONT_SIZES)[number]["id"];
export type ThemeFontSizeOverrides = Partial<Record<ThemeFontSizeId, number>>;

export type ThemeSettings = {
  paletteId: ThemePaletteId;
  fontId: ThemeFontId;
  fontSizeId: ThemeFontSizeId;
  /** Optional custom base px for Compact / Comfortable / Large */
  fontSizeOverrides?: ThemeFontSizeOverrides;
};

export const DEFAULT_THEME: ThemeSettings = {
  paletteId: "institutional",
  fontId: "public-sans",
  fontSizeId: "comfortable",
  fontSizeOverrides: {},
};

export const FONT_SIZE_PX_MIN = 13;
export const FONT_SIZE_PX_MAX = 24;

/** @deprecated id aliases kept so older saved picks still resolve */
const PALETTE_ALIASES: Record<string, string> = {
  "civic-navy": "sapphire-gold",
  "soft-ember": "institutional",
  "amber-mist": "olive-copper",
  "programme-slate": "indigo-sky",
  "meadow-ink": "forest-brass",
  sandstone: "burgundy-seal",
};

export function getPalette(id: string) {
  const resolved = PALETTE_ALIASES[id] || id;
  return THEME_PALETTES.find((p) => p.id === resolved) || THEME_PALETTES[0];
}

export function getFont(id: string) {
  return THEME_FONTS.find((f) => f.id === id) || THEME_FONTS[0];
}

export function getFontSize(id: string) {
  return THEME_FONT_SIZES.find((f) => f.id === id) || THEME_FONT_SIZES[1];
}

export function clampFontSizePx(value: number): number {
  if (!Number.isFinite(value)) return THEME_FONT_SIZES[1].defaultPx;
  const stepped = Math.round(value * 2) / 2;
  return Math.min(FONT_SIZE_PX_MAX, Math.max(FONT_SIZE_PX_MIN, stepped));
}

/** Resolved base px for a size preset (custom override or catalogue default). */
export function resolveFontSizePx(
  sizeId: ThemeFontSizeId | string,
  overrides?: ThemeFontSizeOverrides | null,
): number {
  const preset = getFontSize(sizeId);
  const custom = overrides?.[preset.id as ThemeFontSizeId];
  if (typeof custom === "number" && Number.isFinite(custom)) {
    return clampFontSizePx(custom);
  }
  return preset.defaultPx;
}

export function formatFontSizeScale(px: number): string {
  const n = clampFontSizePx(px);
  return Number.isInteger(n) ? `${n}px` : `${n}px`;
}

function sanitizeFontSizeOverrides(
  raw: unknown,
): ThemeFontSizeOverrides {
  if (!raw || typeof raw !== "object") return {};
  const out: ThemeFontSizeOverrides = {};
  for (const preset of THEME_FONT_SIZES) {
    const value = (raw as Record<string, unknown>)[preset.id];
    if (typeof value === "number" && Number.isFinite(value)) {
      out[preset.id] = clampFontSizePx(value);
    } else if (typeof value === "string" && value.trim()) {
      const parsed = Number.parseFloat(value);
      if (Number.isFinite(parsed)) out[preset.id] = clampFontSizePx(parsed);
    }
  }
  return out;
}

export function readThemeSettings(): ThemeSettings {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME;
    const parsed = JSON.parse(raw) as Partial<ThemeSettings> & {
      fontSizeOverrides?: unknown;
    };
    return {
      paletteId: getPalette(parsed.paletteId || DEFAULT_THEME.paletteId).id,
      fontId: getFont(parsed.fontId || DEFAULT_THEME.fontId).id,
      fontSizeId: getFontSize(parsed.fontSizeId || DEFAULT_THEME.fontSizeId).id,
      fontSizeOverrides: sanitizeFontSizeOverrides(parsed.fontSizeOverrides),
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export function writeThemeSettings(settings: ThemeSettings) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(new CustomEvent("avenues-theme-change", { detail: settings }));
}

export function applyThemeToDocument(settings: ThemeSettings) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const palette = getPalette(settings.paletteId);
  const font = getFont(settings.fontId);
  const size = getFontSize(settings.fontSizeId);
  const sizePx = resolveFontSizePx(settings.fontSizeId, settings.fontSizeOverrides);
  const t = palette.tokens;

  root.style.setProperty("--primary", t.primary);
  root.style.setProperty("--ember", t.ember);
  root.style.setProperty("--ring", t.ring);
  root.style.setProperty("--background", t.background);
  root.style.setProperty("--foreground", t.foreground);
  root.style.setProperty("--card-foreground", t.foreground);
  root.style.setProperty("--popover-foreground", t.foreground);
  root.style.setProperty("--secondary", t.secondary);
  root.style.setProperty("--secondary-foreground", t.foreground);
  root.style.setProperty("--muted", t.muted);
  root.style.setProperty("--muted-foreground", t.mutedForeground);
  root.style.setProperty("--border", t.border);
  root.style.setProperty("--input", t.border);
  root.style.setProperty("--accent", t.accent);
  root.style.setProperty("--accent-foreground", t.foreground);
  root.style.setProperty("--chart-1", t.chart1);
  root.style.setProperty("--chart-4", t.chart4);
  root.style.setProperty("--sidebar-background", t.sidebarBackground);
  root.style.setProperty("--sidebar-foreground", t.sidebarForeground);
  root.style.setProperty("--sidebar-primary", t.sidebarPrimary);
  root.style.setProperty("--sidebar-primary-foreground", t.sidebarPrimaryForeground);
  root.style.setProperty("--sidebar-accent", t.sidebarAccent);
  root.style.setProperty("--sidebar-accent-foreground", t.sidebarAccentForeground);
  root.style.setProperty("--sidebar-border", t.sidebarBorder);
  root.style.setProperty("--sidebar-ring", t.sidebarRing);
  root.style.setProperty("--font-heading", font.heading);
  root.style.setProperty("--font-body", font.body);
  root.style.setProperty("--font-display", font.heading);
  root.style.setProperty("--app-font-size", formatFontSizeScale(sizePx));
  root.dataset.themePalette = palette.id;
  root.dataset.themeFont = font.id;
  root.dataset.themeFontStyle = font.style || "Sans-serif";
  root.dataset.themeSize = size.id;
}
