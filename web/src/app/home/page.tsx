"use client";

import React, { useMemo } from "react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge"; // Adjust path if Badge lives under @/components/ui/Badge
import Tabs, { type TabItem } from "@/components/ui/Tabs"; // Adjust path if Tabs lives under @/components/ui/Tabs
import Table, { type Column } from "@/components/ui/Table"; // Adjust path if Table lives under @/components/ui/Table
import { useTheme } from "@/theme/ThemeProvider";
import type { Tone } from "@/theme/tones";

// Defines a KPI
interface KpiItem {
    title: string;
    value: string;
    delta: string;
    tone: Tone | "accent";
    hint: string;
}

// Defines the rows for the tables
interface SnapshotRow {
    id: string;
    family: string;
    source: string;
    credentials: number;
    capturedAt: string;
    status: "Queued" | "Indexed";
}

interface GroupRow {
    id: string;
    name: string;
    aliases: string;
    activeVictims: number;
    lastSeen: string;
    status: "Synced" | "Monitoring";
}

interface VictimRow {
    id: string;
    organization: string;
    sector: string;
    group: string;
    discoveredAt: string;
    status: "Live" | "Pending";
}

interface FamilyRow {
    id: string;
    name: string;
    snapshots: number;
    share: string;
    lastSeen: string;
    status: "No alerts" | "Elevated";
}

// Stores the kpis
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

// Swap these mock arrays with API/Server Component data when wiring live feeds
const snapshotRows: SnapshotRow[] = [
    {
        id: "snp-1042",
        family: "Lumma",
        source: "telegram-feed-02",
        credentials: 1280,
        capturedAt: "12m ago",
        status: "Queued",
    },
    {
        id: "snp-1041",
        family: "RedLine",
        source: "sensor-eu-west",
        credentials: 640,
        capturedAt: "48m ago",
        status: "Indexed",
    },
];

const groupRows: GroupRow[] = [
    {
        id: "grp-01",
        name: "LockBit 3.0",
        aliases: "ABCD",
        activeVictims: 34,
        lastSeen: "2h ago",
        status: "Synced",
    },
    {
        id: "grp-02",
        name: "Play",
        aliases: "Balloonfly",
        activeVictims: 19,
        lastSeen: "6h ago",
        status: "Monitoring",
    },
];

const victimRows: VictimRow[] = [
    {
        id: "vic-881",
        organization: "Northbridge Logistics",
        sector: "Supply Chain",
        group: "LockBit 3.0",
        discoveredAt: "1h ago",
        status: "Live",
    },
    {
        id: "vic-880",
        organization: "Helios BioLabs",
        sector: "Healthcare",
        group: "Play",
        discoveredAt: "5h ago",
        status: "Pending",
    },
];

const familyRows: FamilyRow[] = [
    {
        id: "fam-01",
        name: "Lumma",
        snapshots: 412,
        share: "38%",
        lastSeen: "12m ago",
        status: "Elevated",
    },
    {
        id: "fam-02",
        name: "Vidar",
        snapshots: 198,
        share: "18%",
        lastSeen: "3h ago",
        status: "No alerts",
    },
];

function EmptyTableState({ message }: { message: string }): React.JSX.Element {
    return (
        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500">
            {message}
        </div>
    );
}

export default function HomePage(): React.JSX.Element {
    const { a } = useTheme();

    // Defines the table tabs
    const tableTabs: TabItem[] = useMemo(() => {
        const snapshotColumns: Column<SnapshotRow>[] = [
            { key: "id", header: "Snapshot ID" },
            { key: "family", header: "Family" },
            { key: "source", header: "Source" },
            {
                key: "credentials",
                header: "Credentials",
                align: "right",
                render: (row) => row.credentials.toLocaleString(),
            },
            { key: "capturedAt", header: "Captured" },
            {
                key: "status",
                header: "Status",
                render: (row) => (
                    <Badge tone={row.status === "Indexed" ? "success" : "warning"}>{row.status}</Badge>
                ),
            },
        ];

        const groupColumns: Column<GroupRow>[] = [
            { key: "name", header: "Group" },
            { key: "aliases", header: "Aliases" },
            { key: "activeVictims", header: "Victims", align: "right" },
            { key: "lastSeen", header: "Last Seen" },
            {
                key: "status",
                header: "Status",
                render: (row) => (
                    <Badge tone={row.status === "Synced" ? "success" : "info"}>{row.status}</Badge>
                ),
            },
        ];

        const victimColumns: Column<VictimRow>[] = [
            { key: "organization", header: "Organization" },
            { key: "sector", header: "Sector" },
            { key: "group", header: "Attributed Group" },
            { key: "discoveredAt", header: "Discovered" },
            {
                key: "status",
                header: "Status",
                render: (row) => (
                    <Badge tone={row.status === "Live" ? "accent" : "warning"}>{row.status}</Badge>
                ),
            },
        ];

        const familyColumns: Column<FamilyRow>[] = [
            { key: "name", header: "Family" },
            {
                key: "snapshots",
                header: "Snapshots",
                align: "right",
                render: (row) => row.snapshots.toLocaleString(),
            },
            { key: "share", header: "Share", align: "right" },
            { key: "lastSeen", header: "Last Seen" },
            {
                key: "status",
                header: "Status",
                render: (row) => (
                    <Badge tone={row.status === "Elevated" ? "warning" : "neutral"}>{row.status}</Badge>
                ),
            },
        ];

        return [
            {
                id: "snapshots",
                label: "Recent Snapshots",
                content: (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Ingestion status</span>
                            <Badge tone="warning">Queued</Badge>
                        </div>
                        <Table
                            caption="Recent infostealer snapshots"
                            columns={snapshotColumns}
                            rows={snapshotRows}
                            getRowKey={(row) => row.id}
                            empty={<EmptyTableState message="No snapshots ingested yet." />}
                        />
                    </div>
                ),
            },
            {
                id: "groups",
                label: "Groups",
                content: (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Feed sync</span>
                            <Badge tone="success">Synced</Badge>
                        </div>
                        <Table
                            caption="Tracked threat actor groups"
                            columns={groupColumns}
                            rows={groupRows}
                            getRowKey={(row) => row.id}
                            empty={<EmptyTableState message="No groups tracked yet." />}
                        />
                    </div>
                ),
            },
            {
                id: "victims",
                label: "Victims",
                content: (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Incident stream</span>
                            <Badge tone="accent">Live</Badge>
                        </div>
                        <Table
                            caption="Reported victim incidents"
                            columns={victimColumns}
                            rows={victimRows}
                            getRowKey={(row) => row.id}
                            empty={<EmptyTableState message="No victim records available." />}
                        />
                    </div>
                ),
            },
            {
                id: "families",
                label: "Infostealer Families",
                content: (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Strain telemetry</span>
                            <Badge tone="neutral">No alerts</Badge>
                        </div>
                        <Table
                            caption="Active infostealer families"
                            columns={familyColumns}
                            rows={familyRows}
                            getRowKey={(row) => row.id}
                            empty={<EmptyTableState message="No infostealer families indexed." />}
                        />
                    </div>
                ),
            },
        ];
    }, []);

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

            {/* Recent records table with Tabs */}
            <section aria-label="Recent activity">
                <Card title="Records Explorer" className="border-slate-200/80 dark:border-slate-800">
                    <div className="mt-2">
                        <Tabs tabs={tableTabs} defaultId="snapshots" />
                    </div>
                </Card>
            </section>
        </div>
    );
}
