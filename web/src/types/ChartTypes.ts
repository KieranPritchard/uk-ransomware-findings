export type ChartSurface = "slate" | "gray" | "zinc" | "neutral" | "stone";

export type ChartAccent =
    | "red"
    | "orange"
    | "amber"
    | "yellow"
    | "lime"
    | "green"
    | "emerald"
    | "teal"
    | "cyan"
    | "sky"
    | "blue"
    | "indigo"
    | "violet"
    | "purple"
    | "fuchsia"
    | "pink"
    | "rose"
    | "slate"
    | "gray"
    | "zinc"
    | "neutral"
    | "stone";

export interface ChartThemeInput {
    accent?: ChartAccent | string;
    surface?: ChartSurface | string;
    /** Explicit override; if omitted, uses MutationObserver + prefers-color-scheme */
    isDark?: boolean;
    fontFamily?: string;
    /** Optional hex override for the primary accent */
    accentHex?: string;
    /** Optional custom palette for multi-series charts (e.g. DonutChart) */
    seriesPalette?: string[];
}

export interface ChartDatum {
    key?: string;
    label: string;
    value: number;
    meta?: string;
}

export interface ChartSummary {
    leftLabel: string;
    leftValue: string | number;
    rightLabel?: string;
    rightValue?: string | number;
}
