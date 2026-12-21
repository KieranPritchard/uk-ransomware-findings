"use client";

import React, { useMemo } from "react";
import { useTheme } from "@/theme/ThemeProvider";
import type { FamilyRecord } from "@/lib/api/dashboard";

interface FamilyShare {
    name: string;
    total: number;
    sharePct: number;
}

export default function TopFamiliesChart({
    families,
    limit = 5,
}: {
    families: FamilyRecord[];
    limit?: number;
}): React.JSX.Element {
    const { a } = useTheme();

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
            const weight = typeof row.count === "number" && Number.isFinite(row.count) && row.count > 0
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

    if (items.length === 0) {
        return (
            <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500">
                No infostealer family records to rank.
            </div>
        );
    }

    const maxTotal = Math.max(1, ...items.map((item) => item.total));

    return (
        <ul className="space-y-3 py-1">
            {items.map((item) => {
                const widthPct = Math.max(6, Math.round((item.total / maxTotal) * 100));
                return (
                    <li key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                            <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                                {item.name}
                            </span>
                            <span className="ml-2 shrink-0 tabular-nums text-slate-500 dark:text-slate-400">
                                {item.total.toLocaleString()} ({item.sharePct}%)
                            </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
                            <div
                                style={{ width: `${widthPct}%` }}
                                className={`h-full rounded-full transition-all duration-300 ${a.bar}`}
                            />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
