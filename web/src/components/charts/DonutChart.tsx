"use client";

import React from "react";
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend,
    type ChartData,
    type ChartOptions,
    type Plugin,
} from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { EmptyState } from "./EmptyState";
import { resolveChartTheme } from "./tokens";
import { useIsDarkMode } from "./useIsDarkMode";
import { ChartDatum, ChartSummary, ChartThemeInput } from "@/types/ChartTypes";

// Registers the needed chart elements
ChartJS.register(ArcElement, Tooltip, Legend);

// Defines the types needed for the components
export interface DonutChartProps {
    data: ChartDatum[];
    centerSubLabel?: string;
    emptyMessage?: string;
    summary?: ChartSummary;
    theme?: ChartThemeInput;
    heightClass?: string;
}

export function DonutChart({
    data,
    centerSubLabel = "TOTAL",
    emptyMessage = "No records available.",
    summary,
    theme,
    heightClass = "h-56",
}: DonutChartProps): React.JSX.Element {
    // Resolves the theme
    const detectedDark = useIsDarkMode(theme?.isDark);
    const { isDark, seriesPalette, palette, fontFamily } = resolveChartTheme(theme, detectedDark);

    // Calculates the total from the data provided and checks if any data was provided
    const total = data.reduce((sum, item) => sum + (Number.isFinite(item.value) ? item.value : 0), 0);
    if (data.length === 0 || total === 0) {
        return <EmptyState message={emptyMessage} className={heightClass} />;
    }

    // Builds the center label
    const centerLabelPlugin: Plugin<"doughnut"> = {
        id: "donutCenterLabel",
        afterDraw(chart) {
            const firstArc = chart.getDatasetMeta(0)?.data?.[0];
            if (!firstArc) return;

            const { ctx } = chart;
            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            ctx.font = `600 18px ${fontFamily}`;
            ctx.fillStyle = palette.tooltipTitle;
            ctx.fillText(total.toLocaleString(), firstArc.x, firstArc.y - 7);

            ctx.font = `500 10px ${fontFamily}`;
            ctx.fillStyle = palette.centerSub;
            ctx.fillText(centerSubLabel, firstArc.x, firstArc.y + 11);
            ctx.restore();
        },
    };

    // Builds the chart data
    const chartData: ChartData<"doughnut"> = {
        labels: data.map((d) => d.label),
        datasets: [
            {
                data: data.map((d) => d.value),
                backgroundColor: data.map((_, i) => seriesPalette[i % seriesPalette.length]),
                hoverBackgroundColor: data.map((_, i) => seriesPalette[i % seriesPalette.length]),
                borderColor: palette.cardBg,
                borderWidth: 3,
                hoverOffset: 8,
                borderRadius: 4,
            },
        ],
    };

    // Defines the options for the chart
    const options: ChartOptions<"doughnut"> = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "68%",
        layout: { padding: { top: 4, right: 6, bottom: 4, left: 4 } },
        plugins: {
            legend: {
                position: "right",
                labels: {
                    boxWidth: 9,
                    boxHeight: 9,
                    padding: 12,
                    usePointStyle: true,
                    pointStyle: "circle",
                    color: palette.label,
                    font: { family: fontFamily, size: 11.5, weight: 500 },
                    generateLabels(chart) {
                        const labels = chart.data.labels ?? [];
                        const values = (chart.data.datasets[0]?.data ?? []) as number[];
                        return labels.map((label, i) => {
                            const val = Number(values[i] ?? 0);
                            const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                            return {
                                text: `${label}  ${pct}%`,
                                fillStyle: seriesPalette[i % seriesPalette.length],
                                strokeStyle: palette.cardBg,
                                lineWidth: 2,
                                hidden: !chart.getDataVisibility(i),
                                index: i,
                                fontColor: palette.label,
                            };
                        });
                    },
                },
            },
            tooltip: {
                enabled: true,
                cornerRadius: 10,
                padding: { top: 10, right: 12, bottom: 10, left: 12 },
                displayColors: true,
                boxWidth: 8,
                boxHeight: 8,
                usePointStyle: true,
                backgroundColor: palette.tooltipBg,
                titleColor: palette.tooltipTitle,
                bodyColor: palette.tooltipBody,
                borderColor: palette.tooltipBorder,
                borderWidth: 1,
                titleFont: { family: fontFamily, size: 12, weight: 600 },
                bodyFont: { family: fontFamily, size: 12, weight: 500 },
                callbacks: {
                    label: (ctx) => {
                        const item = data[ctx.dataIndex];
                        if (!item) return "";
                        const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
                        return ` ${item.value.toLocaleString()} (${pct}%)`;
                    },
                },
            },
        },
    };

    return (
        <div className="space-y-2.5">
            {summary && (
                <div className="flex items-center justify-between px-0.5 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    <span>
                        {summary.leftLabel}:{" "}
                        <strong className="text-slate-900 dark:text-white">{summary.leftValue}</strong>
                    </span>
                    {summary.rightLabel && summary.rightValue !== undefined && (
                        <span>
                            {summary.rightLabel}:{" "}
                            <strong className="text-slate-900 dark:text-white">
                                {summary.rightValue}
                            </strong>
                        </span>
                    )}
                </div>
            )}
            <div className={`${heightClass} w-full`}>
                <Doughnut data={chartData} options={options} plugins={[centerLabelPlugin]} />
            </div>
        </div>
    );
}
