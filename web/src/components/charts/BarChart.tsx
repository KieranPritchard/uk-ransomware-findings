"use client";

import React from "react";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Tooltip,
    type ChartData,
    type ChartOptions,
    type ScriptableContext,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { EmptyState } from "./EmptyState";
import { hexToRgba, resolveChartTheme } from "./tokens";
import { useIsDarkMode } from "./useIsDarkMode";
import type { ChartDatum, ChartSummary, ChartThemeInput } from "@/types/ChartTypes";

// Registers the needed elements for the chart
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

// Defines the charts needed for the bar chart
export interface BarChartProps {
    data: ChartDatum[];
    orientation?: "vertical" | "horizontal";
    datasetLabel?: string;
    emptyMessage?: string;
    summary?: ChartSummary;
    theme?: ChartThemeInput;
    valueAxisMin?: number;
    heightClass?: string;
    maxBarThickness?: number;
    barThickness?: number;
    formatTooltip?: (item: ChartDatum, total: number) => string;
}

export function BarChart({
    data,
    orientation = "vertical",
    datasetLabel = "Value",
    emptyMessage = "No data available.",
    valueAxisMin,
    summary,
    theme,
    heightClass = "h-48",
    maxBarThickness = 40,
    barThickness,
    formatTooltip,
}: BarChartProps): React.JSX.Element {
    // Resolves the themes
    const detectedDark = useIsDarkMode(theme?.isDark);
    const { isDark, accentHex, palette, fontFamily } = resolveChartTheme(theme, detectedDark);

    // Calculates the total sum of the data and checks if data was provided
    const total = data.reduce((sum, item) => sum + (Number.isFinite(item.value) ? item.value : 0), 0);
    if (data.length === 0 || total === 0) {
        return <EmptyState message={emptyMessage} className={heightClass} />;
    }

    // Handles the charts orientation
    const isHorizontal = orientation === "horizontal";
    const xMin = isHorizontal ? valueAxisMin : undefined;
    const yMin = !isHorizontal ? valueAxisMin : undefined;

    const chartData: ChartData<"bar"> = {
        labels: data.map((d, i) => (d.label ? String(d.label) : `#${i + 1}`)),
        datasets: [
            {
                label: datasetLabel,
                data: data.map((d) => d.value),
                backgroundColor: (ctx: ScriptableContext<"bar">) => {
                    const { ctx: canvasCtx, chartArea } = ctx.chart;
                    if (!chartArea) return hexToRgba(accentHex, isDark ? 0.85 : 0.9);
                    const grad = isHorizontal
                        ? canvasCtx.createLinearGradient(chartArea.left, 0, chartArea.right, 0)
                        : canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                    grad.addColorStop(0, hexToRgba(accentHex, isHorizontal ? 0.45 : 0.95));
                    grad.addColorStop(1, hexToRgba(accentHex, isHorizontal ? 0.95 : 0.35));
                    return grad;
                },
                hoverBackgroundColor: accentHex,
                borderColor: hexToRgba(accentHex, 0.9),
                borderWidth: isHorizontal
                    ? { top: 0, right: 1.5, bottom: 0, left: 0 }
                    : { top: 1.5, right: 0, bottom: 0, left: 0 },
                borderRadius: isHorizontal
                    ? { topLeft: 2, bottomLeft: 2, topRight: 8, bottomRight: 8 }
                    : { topLeft: 8, topRight: 8, bottomLeft: 2, bottomRight: 2 },
                borderSkipped: isHorizontal ? "left" : "bottom",
                ...(barThickness ? { barThickness } : { maxBarThickness }),
            },
        ],
    };

    const options: ChartOptions<"bar"> = {
        indexAxis: isHorizontal ? "y" : "x",
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 6, right: 8, left: 0, bottom: 0 } },
        animation: { duration: 350 },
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
                        if (formatTooltip) return ` ${formatTooltip(item, total)}`;
                        const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
                        return ` ${item.value.toLocaleString()} (${pct}%)`;
                    },
                },
            },
        },
        scales: {
            x: isHorizontal
                ? {
                      type: "linear",
                      beginAtZero: xMin === undefined,
                      min: xMin,
                      grid: { display: true, color: palette.grid, tickLength: 0 },
                      border: { display: false, color: palette.grid },
                      ticks: {
                          maxTicksLimit: 5,
                          color: palette.tick,
                          padding: 8,
                          font: { family: fontFamily, size: 11, weight: 500 },
                          callback: (value) => Number(value).toLocaleString(),
                      },
                  }
                : {
                      type: "category",
                      grid: { display: false, color: palette.grid, tickLength: 0 },
                      border: { display: true, color: palette.grid },
                      ticks: {
                          color: palette.tick,
                          padding: 8,
                          font: { family: fontFamily, size: 11, weight: 500 },
                      },
                  },
            y: isHorizontal
                ? {
                      type: "category",
                      grid: { display: false, color: palette.grid, tickLength: 0 },
                      border: { display: true, color: palette.grid },
                      ticks: {
                          color: palette.label,
                          padding: 8,
                          font: { family: fontFamily, size: 12, weight: 500 },
                      },
                  }
                : {
                      type: "linear",
                      beginAtZero: yMin === undefined,
                      min: yMin,
                      grid: { display: true, color: palette.grid, tickLength: 0 },
                      border: { display: false, color: palette.grid },
                      ticks: {
                          maxTicksLimit: 5,
                          precision: 0,
                          color: palette.tick,
                          padding: 8,
                          font: { family: fontFamily, size: 11, weight: 500 },
                          callback: (value) => Number(value).toLocaleString(),
                      },
                  },
        },
    };

    const computedHeight = isHorizontal
        ? `${Math.max(168, data.length * 42 + 20)}px`
        : undefined;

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
            <div style={computedHeight ? { height: computedHeight } : undefined} className={`${heightClass} w-full`}>
                <Bar data={chartData} options={options} />
            </div>
        </div>
    );
}
