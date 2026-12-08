"use client";

import { Check, Paintbrush, RotateCcw, Type } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "@/components/theme/ThemeProvider";
import { SectionCard } from "@/components/common/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FONT_SIZE_PX_MAX,
  FONT_SIZE_PX_MIN,
  THEME_FONTS,
  THEME_FONT_SIZES,
  THEME_PALETTES,
  clampFontSizePx,
  resolveFontSizePx,
  type ThemeFontId,
  type ThemeFontSizeId,
  type ThemePaletteId,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeAppearancePanel() {
  const { settings, setSettings, resetSettings } = useTheme();

  const updateSizePx = (sizeId: ThemeFontSizeId, raw: string) => {
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) return;
    const nextPx = clampFontSizePx(parsed);
    setSettings({
      fontSizeId: sizeId,
      fontSizeOverrides: {
        ...(settings.fontSizeOverrides || {}),
        [sizeId]: nextPx,
      },
    });
  };

  return (
    <SectionCard
      title="Platform appearance"
      description="Distinct rich colour combinations and professional sans-serif fonts for programme-wide use."
      action={<Paintbrush className="h-4 w-4 text-primary" />}
    >
      <div className="space-y-7">
        <div>
          <div className="mb-3">
            <p className="text-sm font-medium text-foreground">Colour palettes</p>
            <p className="type-muted mt-0.5">
              Each palette is a different combination — ember, sapphire/gold, forest, burgundy, teal, indigo, olive, pearl.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {THEME_PALETTES.map((palette) => {
              const active = settings.paletteId === palette.id;
              return (
                <button
                  key={palette.id}
                  type="button"
                  onClick={() => {
                    setSettings({ paletteId: palette.id as ThemePaletteId });
                    toast.success(`Palette: ${palette.label}`);
                  }}
                  className={cn(
                    "rounded-2xl border p-3.5 text-left transition-all",
                    active
                      ? "border-primary bg-primary/8 shadow-sm ring-2 ring-primary/20"
                      : "border-border bg-card hover:border-primary/35 hover:bg-secondary/50",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">{palette.label}</p>
                      <p className="type-muted mt-1">{palette.blurb}</p>
                    </div>
                    {active && (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex gap-1.5">
                    {palette.swatches.map((swatch) => (
                      <span
                        key={swatch}
                        className="h-7 flex-1 rounded-lg border border-black/10 shadow-sm"
                        style={{ backgroundColor: swatch }}
                        title={swatch}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Type className="h-4 w-4 text-primary" /> Professional fonts
            </p>
            <p className="type-muted mb-3">
              Sans-serif style only — applies across every role workspace
            </p>
            <div className="space-y-2">
              {THEME_FONTS.map((font) => {
                const active = settings.fontId === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => {
                      setSettings({ fontId: font.id as ThemeFontId });
                      toast.success(`Font: ${font.label}`);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-all",
                      active
                        ? "border-primary bg-primary/8 ring-2 ring-primary/20"
                        : "border-border hover:border-primary/35 hover:bg-secondary/40",
                    )}
                    style={{ fontFamily: font.body }}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{font.label}</p>
                        <span className="rounded-full border border-border bg-secondary/70 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          {font.style}
                        </span>
                      </div>
                      <p className="type-muted">{font.blurb}</p>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-1 text-sm font-medium text-foreground">Text size</p>
            <p className="type-muted mb-3">
              Pick a preset, then edit its base size (px) — {FONT_SIZE_PX_MIN}–{FONT_SIZE_PX_MAX}
            </p>
            <div className="space-y-2">
              {THEME_FONT_SIZES.map((size) => {
                const active = settings.fontSizeId === size.id;
                const resolvedPx = resolveFontSizePx(size.id, settings.fontSizeOverrides);
                return (
                  <div
                    key={size.id}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 transition-all",
                      active
                        ? "border-primary bg-primary/8 ring-2 ring-primary/20"
                        : "border-border hover:border-primary/35 hover:bg-secondary/40",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSettings({ fontSizeId: size.id as ThemeFontSizeId });
                        toast.success(`Text size: ${size.label}`);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-sm font-medium text-foreground">{size.label}</p>
                      <p className="type-muted">
                        {size.blurb}
                        {resolvedPx !== size.defaultPx ? ` · default ${size.defaultPx}px` : null}
                      </p>
                    </button>
                    <label className="flex shrink-0 items-center gap-1.5">
                      <span className="type-muted text-[11px]">Size</span>
                      <Input
                        type="number"
                        inputMode="decimal"
                        min={FONT_SIZE_PX_MIN}
                        max={FONT_SIZE_PX_MAX}
                        step={0.5}
                        value={resolvedPx}
                        aria-label={`${size.label} base font size in pixels`}
                        className="h-9 w-[4.75rem] text-center tabular-nums"
                        onClick={(event) => event.stopPropagation()}
                        onFocus={() => {
                          if (!active) {
                            setSettings({ fontSizeId: size.id as ThemeFontSizeId });
                          }
                        }}
                        onChange={(event) => {
                          updateSizePx(size.id as ThemeFontSizeId, event.target.value);
                        }}
                        onBlur={(event) => {
                          updateSizePx(size.id as ThemeFontSizeId, event.target.value);
                        }}
                      />
                      <span className="type-muted text-[11px]">px</span>
                    </label>
                    {active && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-2xl border border-border bg-secondary/40 p-4">
              <p className="type-label text-primary">Live preview</p>
              <p className="type-section mt-2">Avenues programme workspace</p>
              <p className="type-body mt-1 text-foreground/75">
                Headings stay medium-bold. Descriptions and helper text stay normal weight for easier reading.
                Sans-serif · base {resolveFontSizePx(settings.fontSizeId, settings.fontSizeOverrides)}px.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="type-muted max-w-xl">
            Changes save on this browser and apply to Student, M&E, Counsellor, Admin, Client and Super Admin.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetSettings();
              toast.success("Appearance reset to Avenues Ember + Public Sans");
            }}
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset appearance
          </Button>
        </div>
      </div>
    </SectionCard>
  );
}
