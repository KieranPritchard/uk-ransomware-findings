"use client";

import React, { useMemo } from "react";
import { AreaLineChart, type ChartDatum } from "../charts";
import { useTheme } from "@/theme/ThemeProvider";

export interface SnapshotPoint {
    capturedAt?: string;
}

export default function SnapshotTrendLineChart({
    snapshots,
    days = 14,
}: {
    snapshots: SnapshotPoint[];
    days?: number;
}): React.JSX.Element {
    // Stores the accent and the surface from the theme hook
    const { accent, surface } = useTheme();

    // Builds the data
    const { data, daily, latestTotal, periodGain } = useMemo(() => {
        // Builds the base data needed for the program
        const safeDays = Math.max(2, Math.floor(days));
        const now = new Date();
        const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
        const keys: string[] = [];
        const labels: string[] = [];
        const counts = new Map<string, number>();

        // Builds the labels for the chart
        for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
            const d = new Date(todayUtc - offset * 24 * 60 * 60 * 1000);
            const key = d.toISOString().slice(0, 10);
            keys.push(key);
            labels.push(d.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" }));
            counts.set(key, 0);
        }

        // Adds the data to the snapshots
        for (const snap of snapshots) {
            if (!snap.capturedAt) continue;
            const dt = new Date(snap.capturedAt);
            if (Number.isNaN(dt.getTime())) continue;
            const key = dt.toISOString().slice(0, 10);
            if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
        }

        // Builds the data points for the charts
        const dailyCounts = keys.map((k) => counts.get(k) ?? 0);
        let running = 0;
        const points: ChartDatum[] = keys.map((key, i) => {
            running += dailyCounts[i] ?? 0;
            return { key, label: labels[i], meta: key, value: running };
        });

        return {
            data: points,
            daily: dailyCounts,
            latestTotal: running,
            periodGain: dailyCounts.reduce((s, v) => s + v, 0),
        };
    }, [snapshots, days]);

    return (
        <AreaLineChart
            data={data}
            datasetLabel="Cumulative Snapshots"
            emptyMessage={`No snapshot trend data in the last ${days} days.`}
            summary={{
                leftLabel: "Cumulative",
                leftValue: latestTotal.toLocaleString(),
                rightLabel: `${days}d added`,
                rightValue: `+${periodGain.toLocaleString()}`,
            }}
            theme={{ accent, surface }}
            formatTooltip={(item, idx) =>
                `${item.value.toLocaleString()} total (+${(daily[idx] ?? 0).toLocaleString()} that day)`
            }
        />
    );
}
