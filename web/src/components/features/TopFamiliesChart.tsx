"use client";

import React, { useMemo } from "react";
import { BarChart, type ChartDatum } from "../charts";
import { useTheme } from "@/theme/ThemeProvider";
import type { FamilyRecord } from "@/lib/api/dashboard";

export default function TopFamiliesChart({
    families,
    limit = 5,
}: {
    families: FamilyRecord[];
    limit?: number;
}): React.JSX.Element {
    const { accent, surface } = useTheme();

    const { data, grandTotal, topTotal, leaderPct } = useMemo(() => {
        if (families.length === 0) {
            return { data: [] as ChartDatum[], grandTotal: 0, topTotal: 0, leaderPct: 0 };
        }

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
        let allTotal = 0;

        for (const row of families) {
            const victimId = row.victimId ?? row.snapshotId;
            if (latestSnapshotByVictim.get(victimId)?.snapshotId !== row.snapshotId) continue;

            const weight =
                typeof row.count === "number" && Number.isFinite(row.count) && row.count > 0
                    ? row.count
                    : 0;
            if (weight === 0) continue;
            const name = row.family?.trim() || "Unknown";
            totals.set(name, (totals.get(name) ?? 0) + weight);
            allTotal += weight;
        }

        const ranked = Array.from(totals.entries())
            .sort(([, aCount], [, bCount]) => bCount - aCount)
            .slice(0, limit)
            .map(([label, value]) => ({ label, value }));

        return {
            data: ranked,
            grandTotal: allTotal,
            topTotal: ranked.reduce((s, i) => s + i.value, 0),
            leaderPct: ranked[0] && allTotal > 0 ? Math.round((ranked[0].value / allTotal) * 100) : 0,
        };
    }, [families, limit]);

    return (
        <BarChart
            data={data}
            orientation="horizontal"
            datasetLabel="Records"
            emptyMessage="No infostealer family records to rank."
            barThickness={12}
            summary={{
                leftLabel: `Top ${data.length}`,
                leftValue: topTotal.toLocaleString(),
                rightLabel: "Leader",
                rightValue: `${leaderPct}%`,
            }}
            theme={{ accent, surface }}
            formatTooltip={(item) => {
                const pct = grandTotal > 0 ? Math.round((item.value / grandTotal) * 100) : 0;
                return `${item.value.toLocaleString()} records (${pct}%)`;
            }}
        />
    );
}
