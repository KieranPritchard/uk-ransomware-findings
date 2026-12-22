"use client";

import React from "react";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    type ChartData,
    type ChartOptions,
    type ScriptableContext,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { EmptyState } from "./EmptyState";
import { hexToRgba, resolveChartTheme } from "./tokens";
import { useIsDarkMode } from "./useIsDarkMode";
import { ChartDatum, ChartSummary, ChartThemeInput } from "@/types/ChartTypes";

// Registers the elements of the charts
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

// Defines the types used for the props of the area chart
export interface AreaLineChartProps {
    data: ChartDatum[];
    datasetLabel?: string;
    emptyMessage?: string;
    summary?: ChartSummary;
    theme?: ChartThemeInput;
    heightClass?: string;
    formatTooltip?: (item: ChartDatum, index: number) => string;
}

export function AreaLineChart({
    data,
    datasetLabel = "Trend",
    emptyMessage = "No trend data available.",
    summary,
    theme,
    heightClass = "h-52",
    formatTooltip,
}: AreaLineChartProps): React.JSX.Element {
    // Resolves the current theme for the correct colours
    const detectedDark = useIsDarkMode(theme?.isDark);
    const { isDark, accentHex, palette, fontFamily } = resolveChartTheme(theme, detectedDark);

    // Gets the last value and checks if data was provided
    const lastValue = data[data.length - 1]?.value ?? 0;
    if (data.length === 0 || lastValue === 0) {
        return <EmptyState message={emptyMessage} className={heightClass} />;
    }

    // Defines the data to build the area chart from
    const chartData: ChartData<"line"> = {
        labels: data.map((d) => d.label),
        datasets: [
            {
                label: datasetLabel,
                data: data.map((d) => d.value),
                borderColor: accentHex,
                borderWidth: 2.25,
                backgroundColor: (ctx: ScriptableContext<"line">) => {
                    const { ctx: canvasCtx, chartArea } = ctx.chart;
                    if (!chartArea) return hexToRgba(accentHex, isDark ? 0.16 : 0.1);
                    const grad = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                    grad.addColorStop(0, hexToRgba(accentHex, isDark ? 0.24 : 0.16));
                    grad.addColorStop(1, hexToRgba(accentHex, 0.01));
                    return grad;
                },
                fill: true,
                tension: 0.38,
                pointRadius: 2.5,
                pointHoverRadius: 5.5,
                pointHoverBorderWidth: 2,
                pointBackgroundColor: accentHex,
                pointBorderColor: palette.cardBg,
                pointHoverBackgroundColor: accentHex,
                pointHoverBorderColor: palette.cardBg,
            },
        ],
    };

    // Defines the options of the chart
    const options: ChartOptions<"line"> = {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 8, right: 8, left: 0, bottom: 0 } },
        interaction: { mode: "index", intersect: false },
        plugins: {
            legend: { display: false },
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
                    title: (items) => {
                        const item = data[items[0]?.dataIndex ?? -1];
                        if (!item) return "";
                        return item.meta ? `${item.label} · ${item.meta}` : item.label;
                    },
                    label: (ctx) => {
                        const item = data[ctx.dataIndex];
                        if (!item) return "";
                        if (formatTooltip) return ` ${formatTooltip(item, ctx.dataIndex)}`;
                        return ` ${item.value.toLocaleString()}`;
                    },
                },
            },
        },
        scales: {
            x: {
                grid: { display: false },
                border: { display: true, color: palette.grid },
                ticks: {
                    color: palette.tick,
                    maxTicksLimit: 7,
                    padding: 6,
                    font: { family: fontFamily, size: 11, weight: 500 },
                },
            },
            y: {
                beginAtZero: true,
                border: { display: false },
                grid: { color: palette.grid, tickLength: 0 },
                ticks: {
                    precision: 0,
                    maxTicksLimit: 5,
                    color: palette.tick,
                    padding: 10,
                    font: { family: fontFamily, size: 11, weight: 500 },
                    callback: (value) => Number(value).toLocaleString(),
                },
            },
        },
    };

    // Returns the chart element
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
                <Line data={chartData} options={options} />
            </div>
        </div>
    );
}
