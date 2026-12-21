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
import type { FamilyRecord } from "@/lib/api/dashboard";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

interface FamilyShare {
    name: string;
    total: number;
    sharePct: number;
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

export default function TopFamiliesChart({
    families,
    limit = 5,
}: {
    families: FamilyRecord[];
    limit?: number;
}): React.JSX.Element {
    const { accent, surface, s } = useTheme();
    const isDark = useIsDarkMode();

    const items = useMemo<FamilyShare[]>(() => {
        if (families.length === 0) return [];

        const latestSnapshotByVictim = new Map<string, { snapshotId: string; updatedAt: number }>();
        for (const row of families) {
            const victimId = row.victimId ?? row.snapshotId;
            const parsedDate = row.sourceUpdatedAt ? Date.parse(row.sourceUpdatedAt) : Number.NEGATIVE_INFINITY;
            const updatedAt = Number.isFinite(parsedDate) ? parsedDate : Number.NEGATIVE_INFINITY;
            const current = latestSnapshotByVictim.get(victimId);
            if (!current || updatedAt > current.updatedAt) {
                latestSnapshotByVictim.set(victimId, { snapshotId: row.snapshotId, updatedAt });
            }
        }

        const totals = new Map<string, number>();
        let grandTotal = 0;

        for (const row of families) {
            const victimId = row.victimId ?? row.snapshotId;
            if (latestSnapshotByVictim.get(victimId)?.snapshotId !== row.snapshotId) continue;

            const name = row.family?.trim() || "Unknown";
            const weight =
                typeof row.count === "number" && Number.isFinite(row.count) && row.count > 0
                    ? row.count
                    : 0;
            if (weight === 0) continue;
            totals.set(name, (totals.get(name) ?? 0) + weight);
            grandTotal += weight;
        }

        return Array.from(totals.entries())
            .sort(([, aCount], [, bCount]) => bCount - aCount)
            .slice(0, limit)
            .map(([name, total]) => ({
                name,
                total,
                sharePct: grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0,
            }));
    }, [families, limit]);

    const emptyBorder = s?.cardHeaderBorder ?? "border-slate-200 dark:border-slate-800";
    const emptyText = s?.textSecondary ?? "text-slate-400 dark:text-slate-500";

    if (items.length === 0) {
        return (
            <div
                className={`flex h-48 items-center justify-center rounded-lg border border-dashed text-sm ${emptyBorder} ${emptyText}`}
            >
                No infostealer family records to rank.
            </div>
        );
    }

    const barColor = ACCENT_HEX[accent] ?? ACCENT_HEX.blue;
    const palette = SURFACE_PALETTE[surface ?? "slate"] ?? SURFACE_PALETTE.slate;
    const gridColor = isDark ? palette.darkGrid : palette.lightGrid;
    const tickColor = isDark ? palette.darkTick : palette.lightTick;

    const data: ChartData<"bar"> = {
        labels: items.map((item) => item.name),
        datasets: [
            {
                label: "Records",
                data: items.map((item) => item.total),
                backgroundColor: barColor,
                hoverBackgroundColor: barColor,
                borderRadius: 999,
                borderSkipped: false,
                barThickness: 10,
            },
        ],
    };

    const options: ChartOptions<"bar"> = {
        indexAxis: "y",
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
                    label: (ctx) => {
                        const item = items[ctx.dataIndex];
                        if (!item) return "";
                        return `${item.total.toLocaleString()} (${item.sharePct}%)`;
                    },
                },
            },
        },
        scales: {
            x: {
                beginAtZero: true,
                grid: { color: gridColor },
                border: { display: false },
                ticks: {
                    color: tickColor,
                    font: { size: 11 },
                    callback: (value) => Number(value).toLocaleString(),
                },
            },
            y: {
                grid: { display: false },
                border: { display: false },
                ticks: {
                    color: isDark ? "#e2e8f0" : "#334155",
                    font: { size: 12, weight: 500 },
                },
            },
        },
    };

    const chartHeight = Math.max(160, items.length * 44 + 24);

    return (
        <div style={{ height: `${chartHeight}px` }} className="w-full">
            <Bar data={data} options={options} />
        </div>
    );
}
