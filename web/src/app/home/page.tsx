"use client";

import React from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge"; // Adjust path if Badge lives under @/components/ui/Badge
import { useTheme } from "@/theme/ThemeProvider";
import type { Tone } from "@/theme/tones";

interface KpiItem {
    title: string;
    value: string;
    delta: string;
    tone: Tone | "accent";
    hint: string;
}

const kpis: KpiItem[] = [
    {
        title: "Number of Groups",
        value: "—",
        delta: "0% vs 7d",
        tone: "accent",
        hint: "Tracked threat actors",
    },
    {
        title: "Number of Victims",
        value: "—",
        delta: "Pending feed",
        tone: "warning",
        hint: "Reported incidents",
    },
    {
        title: "Number of Infostealer Families",
        value: "—",
        delta: "Synced",
        tone: "success",
        hint: "Active malware strains",
    },
    {
        title: "Number of Infostealer Snapshots",
        value: "—",
        delta: "No alerts",
        tone: "neutral",
        hint: "Indexed log captures",
    },
];

export default function HomePage(): React.JSX.Element {
    const { a } = useTheme();

    return (
        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
            {/* Page header */}
            <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                            Dashboard
                        </h1>
                        <Badge tone="accent">Live Telemetry</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Threat intelligence overview across groups, victims, and infostealer telemetry.
                    </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`inline-block h-2 w-2 rounded-full ${a.bar}`} />
                    <Badge tone="neutral">Awaiting feed</Badge>
                </div>
            </header>

            {/* KPI row (4 across on desktop) */}
            <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {kpis.map((kpi) => (
                    <Card
                        key={kpi.title}
                        title={kpi.title}
                        className="flex flex-col justify-between border-slate-200/80 dark:border-slate-800"
                    >
                        <div className="mt-3 flex items-baseline justify-between gap-2">
                            <span className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                                {kpi.value}
                            </span>
                            <Badge tone={kpi.tone}>{kpi.delta}</Badge>
                        </div>
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{kpi.hint}</p>
                    </Card>
                ))}
            </section>

            {/* Main analytics + side feed */}
            <section aria-label="Telemetry breakdown" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <Card
                    title="Snapshot Activity"
                    className="min-h-72 border-slate-200/80 lg:col-span-8 dark:border-slate-800"
                >
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Rolling window</span>
                        <Badge tone="info">7D</Badge>
                    </div>
                    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500">
                        Chart slot (trends over time)
                    </div>
                </Card>

                <Card
                    title="Top Infostealer Families"
                    className="min-h-72 border-slate-200/80 lg:col-span-4 dark:border-slate-800"
                >
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Share</span>
                        <Badge tone="accent">Top 5</Badge>
                    </div>
                    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500">
                        Breakdown slot (distribution)
                    </div>
                </Card>
            </section>

            {/* Recent records table placeholder */}
            <section aria-label="Recent activity">
                <Card title="Recent Snapshots" className="border-slate-200/80 dark:border-slate-800">
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Ingestion status</span>
                        <Badge tone="warning">Queued</Badge>
                    </div>
                    <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500">
                        Table slot (latest groups, victims, or captures)
                    </div>
                </Card>
            </section>
        </div>
    );
}
