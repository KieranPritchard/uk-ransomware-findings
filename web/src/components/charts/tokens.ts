import type { ChartSurface, ChartThemeInput } from "../../types/ChartTypes";

export const DEFAULT_FONT_FAMILY =
    'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const ACCENT_HEX: Record<string, string> = {
    red: "#ef4444",
    orange: "#f97316",
    amber: "#f59e0b",
    yellow: "#eab308",
    lime: "#84cc16",
    green: "#22c55e",
    emerald: "#10b981",
    teal: "#14b8a6",
    cyan: "#06b6d4",
    sky: "#0ea5e9",
    blue: "#3b82f6",
    indigo: "#6366f1",
    violet: "#8b5cf6",
    purple: "#a855f7",
    fuchsia: "#d946ef",
    pink: "#ec4899",
    rose: "#f43f5e",
    slate: "#64748b",
    gray: "#6b7280",
    zinc: "#71717a",
    neutral: "#737373",
    stone: "#78716c",
};

export const HARMONIC_SERIES = [
    "#3b82f6",
    "#ec4899",
    "#10b981",
    "#f59e0b",
    "#8b5cf6",
    "#06b6d4",
    "#64748b",
];

interface SurfacePalette {
    cardBg: string;
    grid: string;
    tick: string;
    label: string;
    centerSub: string;
    tooltipBg: string;
    tooltipBorder: string;
    tooltipTitle: string;
    tooltipBody: string;
}

const SURFACE_PALETTES: Record<ChartSurface, { light: SurfacePalette; dark: SurfacePalette }> = {
    slate: {
        light: {
            cardBg: "#ffffff",
            grid: "rgba(15, 23, 42, 0.06)",
            tick: "#64748b",
            label: "#334155",
            centerSub: "#64748b",
            tooltipBg: "rgba(255, 255, 255, 0.96)",
            tooltipBorder: "rgba(15, 23, 42, 0.12)",
            tooltipTitle: "#0f172a",
            tooltipBody: "#334155",
        },
        dark: {
            cardBg: "#0f172a",
            grid: "rgba(148, 163, 184, 0.12)",
            tick: "#94a3b8",
            label: "#e2e8f0",
            centerSub: "#94a3b8",
            tooltipBg: "rgba(15, 23, 42, 0.96)",
            tooltipBorder: "rgba(148, 163, 184, 0.22)",
            tooltipTitle: "#f8fafc",
            tooltipBody: "#cbd5e1",
        },
    },
    gray: {
        light: {
            cardBg: "#ffffff",
            grid: "rgba(17, 24, 39, 0.06)",
            tick: "#6b7280",
            label: "#374151",
            centerSub: "#6b7280",
            tooltipBg: "rgba(255, 255, 255, 0.96)",
            tooltipBorder: "rgba(17, 24, 39, 0.12)",
            tooltipTitle: "#111827",
            tooltipBody: "#374151",
        },
        dark: {
            cardBg: "#111827",
            grid: "rgba(156, 163, 175, 0.12)",
            tick: "#9ca3af",
            label: "#e5e7eb",
            centerSub: "#9ca3af",
            tooltipBg: "rgba(17, 24, 39, 0.96)",
            tooltipBorder: "rgba(156, 163, 175, 0.22)",
            tooltipTitle: "#f9fafb",
            tooltipBody: "#d1d5db",
        },
    },
    zinc: {
        light: {
            cardBg: "#ffffff",
            grid: "rgba(24, 24, 27, 0.06)",
            tick: "#71717a",
            label: "#3f3f46",
            centerSub: "#71717a",
            tooltipBg: "rgba(255, 255, 255, 0.96)",
            tooltipBorder: "rgba(24, 24, 27, 0.12)",
            tooltipTitle: "#18181b",
            tooltipBody: "#3f3f46",
        },
        dark: {
            cardBg: "#18181b",
            grid: "rgba(161, 161, 170, 0.12)",
            tick: "#a1a1aa",
            label: "#e4e4e7",
            centerSub: "#a1a1aa",
            tooltipBg: "rgba(24, 24, 27, 0.96)",
            tooltipBorder: "rgba(161, 161, 170, 0.22)",
            tooltipTitle: "#fafafa",
            tooltipBody: "#d4d4d8",
        },
    },
    neutral: {
        light: {
            cardBg: "#ffffff",
            grid: "rgba(23, 23, 23, 0.06)",
            tick: "#737373",
            label: "#404040",
            centerSub: "#737373",
            tooltipBg: "rgba(255, 255, 255, 0.96)",
            tooltipBorder: "rgba(23, 23, 23, 0.12)",
            tooltipTitle: "#171717",
            tooltipBody: "#404040",
        },
        dark: {
            cardBg: "#171717",
            grid: "rgba(163, 163, 163, 0.12)",
            tick: "#a3a3a3",
            label: "#e5e5e5",
            centerSub: "#a3a3a3",
            tooltipBg: "rgba(23, 23, 23, 0.96)",
            tooltipBorder: "rgba(163, 163, 163, 0.22)",
            tooltipTitle: "#fafafa",
            tooltipBody: "#d4d4d4",
        },
    },
    stone: {
        light: {
            cardBg: "#ffffff",
            grid: "rgba(28, 25, 23, 0.06)",
            tick: "#78716c",
            label: "#44403c",
            centerSub: "#78716c",
            tooltipBg: "rgba(255, 255, 255, 0.96)",
            tooltipBorder: "rgba(28, 25, 23, 0.12)",
            tooltipTitle: "#1c1917",
            tooltipBody: "#44403c",
        },
        dark: {
            cardBg: "#1c1917",
            grid: "rgba(168, 162, 158, 0.12)",
            tick: "#a8a29e",
            label: "#e7e5e4",
            centerSub: "#a8a29e",
            tooltipBg: "rgba(28, 25, 23, 0.96)",
            tooltipBorder: "rgba(168, 162, 158, 0.22)",
            tooltipTitle: "#fafaf9",
            tooltipBody: "#d6d3d1",
        },
    },
};

export function hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace("#", "");
    const num = Number.parseInt(clean, 16);
    if (Number.isNaN(num)) return `rgba(59, 130, 246, ${alpha})`;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveChartTheme(input: ChartThemeInput | undefined, detectedDark: boolean) {
    const isDark = input?.isDark ?? detectedDark;
    const surfaceKey = (input?.surface ?? "slate") as ChartSurface;
    const surfacePair = SURFACE_PALETTES[surfaceKey] ?? SURFACE_PALETTES.slate;
    const palette = isDark ? surfacePair.dark : surfacePair.light;

    const accentKey = (input?.accent ?? "blue").toLowerCase();
    const accentHex = input?.accentHex ?? ACCENT_HEX[accentKey] ?? ACCENT_HEX.blue;
    const seriesPalette =
        input?.seriesPalette && input.seriesPalette.length > 0
            ? input.seriesPalette
            : [accentHex, ...HARMONIC_SERIES.filter((c) => c !== accentHex)];

    return {
        isDark,
        accentHex,
        seriesPalette,
        palette,
        fontFamily: input?.fontFamily ?? DEFAULT_FONT_FAMILY,
    };
}
