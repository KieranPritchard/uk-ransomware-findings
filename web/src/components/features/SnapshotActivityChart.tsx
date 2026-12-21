"use client";

import React, { useMemo } from "react";
import { useTheme } from "@/theme/ThemeProvider";
import type { SnapshotRecord } from "@/lib/api/dashboard";

interface DayBucket {
    key: string;
    label: string;
    count: number;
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
    const { a } = useTheme();

    const buckets = useMemo<DayBucket[]>(() => {
        const now = new Date();
        const map = new Map<string, DayBucket>();
        const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

        for (let offset = days - 1; offset >= 0; offset -= 1) {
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

    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    const total = buckets.reduce((sum, b) => sum + b.count, 0);

    if (total === 0) {
        return (
            <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500">
                No snapshot captures in the last {days} days.
            </div>
        );
    }

    return (
        <div className="flex h-48 flex-col justify-between pt-2">
            <div className="flex h-36 items-end gap-2 sm:gap-3">
                {buckets.map((b) => {
                    const heightPct = b.count === 0
                        ? 0
                        : Math.max(6, Math.round((b.count / maxCount) * 100));
                    return (
                        <div key={b.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                            <span className="text-[11px] font-medium tabular-nums text-slate-600 dark:text-slate-300">
                                {b.count}
                            </span>
                            <div className="flex h-28 w-full items-end rounded-md bg-slate-100 p-0.5 dark:bg-white/[0.04]">
                                <div
                                    title={`${b.label} (${b.key}): ${b.count} snapshots`}
                                    style={{ height: `${heightPct}%` }}
                                    className={`w-full rounded-sm transition-all duration-300 ${a.bar}`}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="flex gap-2 sm:gap-3">
                {buckets.map((b) => (
                    <span
                        key={b.key}
                        className="flex-1 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                        {b.label}
                    </span>
                ))}
            </div>
        </div>
    );
}
