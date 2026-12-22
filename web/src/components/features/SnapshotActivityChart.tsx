"use client";

import React, { useMemo } from "react";
import { useTheme } from "@/theme/ThemeProvider";
import type { SnapshotRecord } from "@/lib/api/dashboard";
import { BarChart, type BarChartProps } from "../charts/BarChart";
import { ChartDatum } from "../charts";
export { BarChart, type BarChartProps };

// Function to get the raw snapshot data
function getSnapshotDate(row: SnapshotRecord): Date | null {
    // Gets the raw data from the snapshot data
    const raw = row.sourceUpdatedAt ?? row.createdAt;
    if (!raw) return null;

    // Parses the date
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
    // Stores the accent and the surface from the theme hook
    const { accent, surface } = useTheme();

    // Builds the data
    const { data, total, peak } = useMemo(() => {
        const safeDays = Math.max(1, Math.floor(days)); // Calculates the safe days to use
        const now = new Date(); // Gets the current date
        const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()); // Gets todays date
        const buckets = new Map<string, ChartDatum>(); // Maps out the data

        // Builds hte offset of the data to correctly label and build the data
        for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
            const d = new Date(todayUtc - offset * 24 * 60 * 60 * 1000);
            const key = d.toISOString().slice(0, 10);
            buckets.set(key, {
                key,
                label: d.toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" }),
                meta: key,
                value: 0,
            });
        }

        // Adds the snapshots to the buckets
        for (const snap of snapshots) {
            const dt = getSnapshotDate(snap);
            if (!dt) continue;
            const bucket = buckets.get(dt.toISOString().slice(0, 10));
            if (bucket) bucket.value += 1;
        }

        // Stores the items from the values in the buckets
        const items = Array.from(buckets.values());
        return {
            data: items,
            total: items.reduce((s, i) => s + i.value, 0),
            peak: Math.max(0, ...items.map((i) => i.value)),
        };
    }, [snapshots, days]);

    return (
        <BarChart
            data={data}
            orientation="vertical"
            datasetLabel="Snapshots"
            emptyMessage={`No snapshot captures in the last ${days} days.`}
            summary={{
                leftLabel: "Total",
                leftValue: total.toLocaleString(),
                rightLabel: "Peak",
                rightValue: peak.toLocaleString(),
            }}
            theme={{ accent, surface }}
            formatTooltip={(item) =>
                `${item.value.toLocaleString()} ${item.value === 1 ? "snapshot" : "snapshots"}`
            }
        />
    );
}
