"use client";

import React, { useMemo } from "react";
import { DonutChart, type ChartDatum } from "../charts";
import { useTheme } from "@/theme/ThemeProvider";

export interface SectorDatum {
    sector: string;
    count: number;
}

export default function VictimSectorsPieChart({
    sectors,
    limit = 6,
}: {
    sectors: SectorDatum[];
    limit?: number;
}): React.JSX.Element {
    const { accent, surface } = useTheme();

    const { data, total, leader } = useMemo(() => {
        const totals = new Map<string, number>();
        for (const row of sectors) {
            const label = row.sector?.trim() || "Unknown";
            const count = Number.isFinite(row.count) && row.count > 0 ? row.count : 0;
            if (count > 0) totals.set(label, (totals.get(label) ?? 0) + count);
        }

        const sorted = Array.from(totals.entries()).sort(([, a], [, b]) => b - a);
        const sliced: ChartDatum[] =
            sorted.length <= limit
                ? sorted.map(([label, value]) => ({ label, value }))
                : [
                      ...sorted.slice(0, limit).map(([label, value]) => ({ label, value })),
                      ...(sorted.slice(limit).reduce((s, [, c]) => s + c, 0) > 0
                          ? [
                                {
                                    label: "Other",
                                    value: sorted.slice(limit).reduce((s, [, c]) => s + c, 0),
                                },
                            ]
                          : []),
                  ];

        const sum = sliced.reduce((s, i) => s + i.value, 0);
        return { data: sliced, total: sum, leader: sliced[0] };
    }, [sectors, limit]);

    const leaderPct = leader && total > 0 ? Math.round((leader.value / total) * 100) : 0;

    return (
        <DonutChart
            data={data}
            centerSubLabel="VICTIMS"
            emptyMessage="No victim sector records available."
            summary={{
                leftLabel: "Sectors",
                leftValue: data.length,
                ...(leader ? { rightLabel: "Top", rightValue: `${leader.label} (${leaderPct}%)` } : {}),
            }}
            theme={{ accent, surface }}
        />
    );
}
