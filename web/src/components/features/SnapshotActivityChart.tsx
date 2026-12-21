"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Tooltip,
    type ChartData,
    type ChartOptions,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { useTheme } from "@/theme/ThemeProvider";
import type { SnapshotRecord } from "@/lib/api/dashboard";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

interface DayBucket {
    key: string;
    label: string;
    count: number;
}

const ACCENT_HEX: Record<string, string> = {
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

const SURFACE_PALETTE: Record<
    string,
    {
        lightGrid: string;
        darkGrid: string;
        lightTick: string;
        darkTick: string;
        lightTooltipBg: string;
        darkTooltipBg: string;
        lightTooltipBorder: string;
        darkTooltipBorder: string;
    }
> = {
    slate: {
        lightGrid: "rgba(15, 23, 42, 0.08)",
        darkGrid: "rgba(255, 255, 255, 0.08)",
        lightTick: "#475569",
        darkTick: "#94a3b8",
        lightTooltipBg: "#ffffff",
        darkTooltipBg: "#0f172a",
        lightTooltipBorder: "#e2e8f0",
        darkTooltipBorder: "#1e293b",
    },
    gray: {
        lightGrid: "rgba(17, 24, 39, 0.08)",
        darkGrid: "rgba(255, 255, 255, 0.08)",
        lightTick: "#4b5563",
        darkTick: "#9ca3af",
        lightTooltipBg: "#ffffff",
        darkTooltipBg: "#111827",
        lightTooltipBorder: "#e5e7eb",
        darkTooltipBorder: "#1f2937",
    },
    zinc: {
        lightGrid: "rgba(24, 24, 27, 0.08)",
        darkGrid: "rgba(255, 255, 255, 0.08)",
        lightTick: "#52525b",
        darkTick: "#a1a1aa",
        lightTooltipBg: "#ffffff",
        darkTooltipBg: "#18181b",
        lightTooltipBorder: "#e4e4e7",
        darkTooltipBorder: "#27272a",
    },
    neutral: {
        lightGrid: "rgba(23, 23, 23, 0.08)",
        darkGrid: "rgba(255, 255, 255, 0.08)",
        lightTick: "#525252",
        darkTick: "#a3a3a3",
        lightTooltipBg: "#ffffff",
        darkTooltipBg: "#171717",
        lightTooltipBorder: "#e5e5e5",
        darkTooltipBorder: "#262626",
    },
    stone: {
        lightGrid: "rgba(28, 25, 23, 0.08)",
        darkGrid: "rgba(255, 255, 255, 0.08)",
        lightTick: "#57534e",
        darkTick: "#a8a29e",
        lightTooltipBg: "#ffffff",
        darkTooltipBg: "#1c1917",
        lightTooltipBorder: "#e7e5e4",
        darkTooltipBorder: "#292524",
    },
};

function useIsDarkMode(): boolean {
    const [isDark, setIsDark] = useState<boolean>(() =>
        typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false,
    );

    useEffect(() => {
        if (typeof document === "undefined") return;
        const root = document.documentElement;
        const update = () => setIsDark(root.classList.contains("dark"));
        update();

        const observer = new MutationObserver(update);
        observer.observe(root, { attributes: true, attributeFilter: ["class"] });
        return () => observer.disconnect();
    }, []);

    return isDark;
}

function getSnapshotDate(row: SnapshotRecord): Date | null {
    const raw = row.sourceUpdatedAt ?? row.createdAt;
    if (!raw) return null;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export default function SnapshotActivityChart({
    snapshots,
    days = 7,
}: {
    snapshots: SnapshotRecord[];
    days?: number;
}): React.JSX.Element {
    const { accent, surface, s } = useTheme();
    const isDark = useIsDarkMode();

    const buckets = useMemo<DayBucket[]>(() => {
        const safeDays = Math.max(1, Math.floor(days));
        const now = new Date();
        const map = new Map<string, DayBucket>();
        const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

        for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
            const d = new Date(todayUtc - offset * 24 * 60 * 60 * 1000);
            const key = d.toISOString().slice(0, 10);
            const label = d.toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" });
            map.set(key, { key, label, count: 0 });
        }

        for (const snap of snapshots) {
            const dt = getSnapshotDate(snap);
            if (!dt) continue;
            const key = dt.toISOString().slice(0, 10);
            const bucket = map.get(key);
            if (bucket) bucket.count += 1;
        }

        return Array.from(map.values());
    }, [snapshots, days]);

    const total = buckets.reduce((sum, b) => sum + b.count, 0);

    const emptyBorder = s?.cardHeaderBorder ?? "border-slate-200 dark:border-slate-800";
    const emptyText = s?.textSecondary ?? "text-slate-400 dark:text-slate-500";

    if (total === 0) {
        return (
            <div
                className={`flex h-48 items-center justify-center rounded-lg border border-dashed text-sm ${emptyBorder} ${emptyText}`}
            >
                No snapshot captures in the last {days} days.
            </div>
        );
    }

    const barColor = ACCENT_HEX[accent] ?? ACCENT_HEX.blue;
    const palette = SURFACE_PALETTE[surface ?? "slate"] ?? SURFACE_PALETTE.slate;
    const gridColor = isDark ? palette.darkGrid : palette.lightGrid;
    const tickColor = isDark ? palette.darkTick : palette.lightTick;

    const data: ChartData<"bar"> = {
        labels: buckets.map((b) => b.label),
        datasets: [
            {
                label: "Snapshots",
                data: buckets.map((b) => b.count),
                backgroundColor: barColor,
                hoverBackgroundColor: barColor,
                borderRadius: 6,
                borderSkipped: false,
                maxBarThickness: 36,
            },
        ],
    };

    const options: ChartOptions<"bar"> = {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 300 },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: isDark ? palette.darkTooltipBg : palette.lightTooltipBg,
                titleColor: isDark ? "#f8fafc" : "#0f172a",
                bodyColor: isDark ? "#cbd5e1" : "#334155",
                borderColor: isDark ? palette.darkTooltipBorder : palette.lightTooltipBorder,
                borderWidth: 1,
                padding: 10,
                displayColors: false,
                callbacks: {
                    title: (items) => {
                        const first = items[0];
                        if (!first) return "";
                        const bucket = buckets[first.dataIndex];
                        return bucket ? `${bucket.label} (${bucket.key})` : "";
                    },
                    label: (ctx) => {
                        const count = Number(ctx.raw ?? 0);
                        return `${count.toLocaleString()} ${count === 1 ? "snapshot" : "snapshots"}`;
                    },
                },
            },
        },
        scales: {
            x: {
                grid: { display: false },
                border: { display: false },
                ticks: {
                    color: tickColor,
                    font: { size: 12 },
                },
            },
            y: {
                beginAtZero: true,
                grid: { color: gridColor },
                border: { display: false },
                ticks: {
                    precision: 0,
                    color: tickColor,
                    font: { size: 11 },
                    callback: (value) => Number(value).toLocaleString(),
                },
            },
        },
    };

    return (
        <div className="h-48 w-full pt-2">
            <Bar data={data} options={options} />
        </div>
    );
}
