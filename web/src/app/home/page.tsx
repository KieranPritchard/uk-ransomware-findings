"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Tabs, { type TabItem } from "@/components/ui/Tabs";
import Table, { type Column } from "@/components/ui/Table";
import { useTheme } from "@/theme/ThemeProvider";
import type { Tone } from "@/theme/tones";
import { fetchDashboardFromEndpoints } from "@/lib/api/dashboard";
import { DashboardSummary, FamilyRow, GroupRow, SnapshotRow, VictimRow } from "@/types/HomePage";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import SnapshotActivityChart from "@/components/features/SnapshotActivityChart";
import TopFamiliesChart from "@/components/features/TopFamiliesChart";
import Button from "@/components/ui/Button";
import VictimSectorsPieChart from "@/components/features/VictimSectorsPieChart";
import SnapshotTrendLineChart from "@/components/features/SnapshotTrendLineChart";


// Per-tab request state so one failing endpoint does not block the rest
interface SectionState<T> {
    rows: T[];
    loading: boolean;
    error: string | null;
}

const initialSection = <T,>(): SectionState<T> => ({
    rows: [],
    loading: true,
    error: null,
});

function getAxiosErrorMessage(err: unknown, fallback: string): string {
    if (axios.isAxiosError<{ message?: string }>(err)) {
        return err.response?.data?.message ?? err.message ?? fallback;
    }
    return err instanceof Error ? err.message : fallback;
}

function TableStateBox({ message, tone = "neutral" }: { message: string; tone?: Tone | "accent" }) {
    return (
        <div className="flex h-36 items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <Badge tone={tone}>{message}</Badge>
        </div>
    );
}

export default function HomePage(): React.JSX.Element {
    const { a, s } = useTheme();

    // Brings in the routing
    const router = useRouter();
    const { user, loading } = useAuth<unknown>();

    // Dashboard summary KPIs and tabbed table datasets
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [snapshots, setSnapshots] = useState<SectionState<SnapshotRow>>(initialSection);
    const [groups, setGroups] = useState<SectionState<GroupRow>>(initialSection);
    const [victims, setVictims] = useState<SectionState<VictimRow>>(initialSection);
    const [families, setFamilies] = useState<SectionState<FamilyRow>>(initialSection);

    // Fetches all dashboard endpoints in parallel and isolates partial failures
    const loadDashboard = useCallback(async (signal?: AbortSignal) => {
        setSnapshots((s) => ({ ...s, loading: true, error: null }));
        setGroups((s) => ({ ...s, loading: true, error: null }));
        setVictims((s) => ({ ...s, loading: true, error: null }));
        setFamilies((s) => ({ ...s, loading: true, error: null }));

        const { data, errors } = await fetchDashboardFromEndpoints(signal);
        if (signal?.aborted) return;

        setSummary({
            groupsCount: data.summary.groupsCount,
            groupsDelta: "0% vs 7d",
            victimsCount: data.summary.victimsCount,
            victimsDelta: "Pending feed",
            familiesCount: data.summary.familiesCount,
            familiesDelta: "Synced",
            snapshotsCount: data.summary.snapshotsCount,
            snapshotsDelta: "No alerts",
        });

        const toSection = <T,>(rows: T[], err: unknown, fallback: string): SectionState<T> => ({
            rows,
            loading: false,
            error: err ? (axios.isCancel(err) ? null : getAxiosErrorMessage(err, fallback)) : null,
        });

        const snapshotRows: SnapshotRow[] = data.snapshots.map((snapshot) => ({
            id: snapshot._id,
            family: "Unknown",
            source: "API",
            credentials: 0,
            capturedAt: snapshot.sourceUpdatedAt ?? snapshot.createdAt ?? "Unknown",
            status: snapshot.sourceUpdatedAt ? "Indexed" : "Pending",
        }));
        const groupRows: GroupRow[] = data.groups.map((group) => ({
            id: group._id,
            name: group.name,
            aliases: "",
            activeVictims: group.victimCount ?? 0,
            lastSeen: group.updatedAt ?? group.createdAt ?? "Unknown",
            status: "Synced",
        }));
        const victimRows: VictimRow[] = data.victims.map((victim) => ({
            id: victim._id,
            organization: victim.organization ?? victim.name ?? "Unknown",
            sector: victim.sector ?? "Unknown",
            group: victim.group ?? "Unknown",
            discoveredAt: victim.discoveredAt ?? "Unknown",
            status: "Live",
        }));
        const familyRows: FamilyRow[] = data.families.map((family) => ({
            id: family._id,
            name: family.family,
            snapshots: family.count ?? 0,
            share: "—",
            lastSeen: family.sourceUpdatedAt ?? "Unknown",
            status: (family.count ?? 0) > 0 ? "Elevated" : "Stable",
        }));

        setSnapshots(toSection(snapshotRows, errors.snapshots, "Failed to load snapshots."));
        setGroups(toSection(groupRows, errors.groups, "Failed to load groups."));
        setVictims(toSection(victimRows, errors.victims, "Failed to load victims."));
        setFamilies(toSection(familyRows, errors.families, "Failed to load families."));
    }, []);

    // Checks if a user is logged in
    useEffect(() => {
        if (!loading && !user) router.replace("/login");
    }, [loading, user, router]);


    // Cancel in-flight axios requests on unmount
    useEffect(() => {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => {
            void loadDashboard(controller.signal);
        }, 0);

        return () => {
            window.clearTimeout(timeoutId);
            controller.abort();
        };
    }, [loadDashboard]);

    // KPI card definitions derived from the latest summary response
    const kpis = useMemo(
        () => [
            {
                title: "Number of Groups",
                value: summary ? summary.groupsCount.toLocaleString() : "—",
                delta: summary?.groupsDelta ?? "0% vs 7d",
                tone: "accent" as const,
                hint: "Tracked threat actors",
            },
            {
                title: "Number of Victims",
                value: summary ? summary.victimsCount.toLocaleString() : "—",
                delta: summary?.victimsDelta ?? "Pending feed",
                tone: "warning" as const,
                hint: "Reported incidents",
            },
            {
                title: "Number of Infostealer Families",
                value: summary ? summary.familiesCount.toLocaleString() : "—",
                delta: summary?.familiesDelta ?? "Synced",
                tone: "success" as const,
                hint: "Active malware strains",
            },
            {
                title: "Number of Infostealer Snapshots",
                value: summary ? summary.snapshotsCount.toLocaleString() : "—",
                delta: summary?.snapshotsDelta ?? "No alerts",
                tone: "neutral" as const,
                hint: "Indexed log captures",
            },
        ],
        [summary]
    );

    // Table column definitions per tab
    const snapshotColumns: Column<SnapshotRow>[] = useMemo(
        () => [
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
        ],
        []
    );

    const groupColumns: Column<GroupRow>[] = useMemo(
        () => [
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
        ],
        []
    );

    const victimColumns: Column<VictimRow>[] = useMemo(
        () => [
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
        ],
        []
    );

    const familyColumns: Column<FamilyRow>[] = useMemo(
        () => [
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
        ],
        []
    );

    // Shared loading / error / empty wrapper for each tab table
    const renderSectionTable = <T,>(
        state: SectionState<T>,
        columns: Column<T>[],
        getRowKey: (row: T) => string | number,
        caption: string,
        emptyMessage: string
    ) => {
        if (state.loading) {
            return <TableStateBox message="Loading…" tone="info" />;
        }
        if (state.error) {
            return (
                <div className="flex h-36 flex-col items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 text-sm">
                    <Badge tone="warning">{state.error}</Badge>
                    <button
                        type="button"
                        onClick={() => void loadDashboard()}
                        className="text-xs font-medium underline"
                    >
                        Retry
                    </button>
                </div>
            );
        }
        return (
            <Table
                caption={caption}
                columns={columns}
                rows={state.rows}
                getRowKey={getRowKey}
                empty={<TableStateBox message={emptyMessage} tone="neutral" />}
            />
        );
    };

    const tableTabs: TabItem[] = [
        {
            id: "snapshots",
            label: "Recent Snapshots",
            content: (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Ingestion status</span>
                        <Badge tone={snapshots.error ? "warning" : "success"}>
                            {snapshots.loading ? "Syncing" : snapshots.error ? "Error" : "Live"}
                        </Badge>
                    </div>
                    {renderSectionTable(
                        snapshots,
                        snapshotColumns,
                        (row) => row.id,
                        "Recent infostealer snapshots",
                        "No snapshots ingested yet."
                    )}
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
                    {renderSectionTable(
                        groups,
                        groupColumns,
                        (row) => row.id,
                        "Tracked threat actor groups",
                        "No groups tracked yet."
                    )}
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
                    {renderSectionTable(
                        victims,
                        victimColumns,
                        (row) => row.id,
                        "Reported victim incidents",
                        "No victim records available."
                    )}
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
                    {renderSectionTable(
                        families,
                        familyColumns,
                        (row) => row.id,
                        "Active infostealer families",
                        "No infostealer families indexed."
                    )}
                </div>
            ),
        },
    ];

    return (
        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
            {/* Page header & manual refresh trigger */}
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
                    <Button
                        type="button"
                        onClick={() => void loadDashboard()}
                        className="rounded-md focus-visible:outline-2"
                    >
                        Refresh feed
                    </Button>
                </div>
            </header>

            {/* KPI cards */}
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
                    {snapshots.loading ? (
                        <TableStateBox message="Loading…" tone="info" />
                    ) : snapshots.error ? (
                        <TableStateBox message={snapshots.error} tone="warning" />
                    ) : (
                        <SnapshotActivityChart
                            snapshots={snapshots.rows.map((snapshot) => ({
                                _id: String(snapshot.id),
                                sourceUpdatedAt: snapshot.capturedAt,
                            }))}
                            days={7}
                        />
                    )}
                </Card>

                <Card
                    title="Top Infostealer Families"
                    className="min-h-72 border-slate-200/80 lg:col-span-4 dark:border-slate-800"
                >
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Share</span>
                        <Badge tone="accent">Top 5</Badge>
                    </div>
                    {families.loading ? (
                        <TableStateBox message="Loading…" tone="info" />
                    ) : families.error ? (
                        <TableStateBox message={families.error} tone="warning" />
                    ) : (
                        <TopFamiliesChart
                            families={families.rows.map((family) => ({
                                _id: String(family.id),
                                snapshotId: "",
                                family: family.name,
                                count: family.snapshots,
                                sourceUpdatedAt: family.lastSeen === "Unknown" ? undefined : family.lastSeen,
                            }))}
                            limit={5}
                        />
                    )}
                </Card>
            </section>

            {/* Sector distribution & cumulative snapshot trend */}
            <section aria-label="Trends and distribution" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <Card
                    title="Cumulative Snapshot Trend"
                    className="min-h-72 lg:col-span-7"
                >
                    <div className="mb-3 flex items-center justify-between">
                        <span className={`text-xs ${s?.textSecondary ?? "text-slate-500 dark:text-slate-400"}`}>
                            Rolling capture curve
                        </span>
                        <Badge tone="info">14D</Badge>
                    </div>
                    {snapshots.loading ? (
                        <TableStateBox message="Loading…" tone="info" />
                    ) : snapshots.error ? (
                        <TableStateBox message={snapshots.error} tone="warning" />
                    ) : (
                        <SnapshotTrendLineChart
                            snapshots={snapshots.rows.map((row) => ({ capturedAt: row.capturedAt }))}
                            days={14}
                        />
                    )}
                </Card>

                <Card
                    title="Victims by Sector"
                    className="min-h-72 lg:col-span-5"
                >
                    <div className="mb-3 flex items-center justify-between">
                        <span className={`text-xs ${s?.textSecondary ?? "text-slate-500 dark:text-slate-400"}`}>
                            Distribution
                        </span>
                        <Badge tone="accent">Top 6</Badge>
                    </div>
                    {victims.loading ? (
                        <TableStateBox message="Loading…" tone="info" />
                    ) : victims.error ? (
                        <TableStateBox message={victims.error} tone="warning" />
                    ) : (
                        <VictimSectorsPieChart
                            sectors={victims.rows.map((row) => ({ sector: row.sector, count: 1 }))}
                            limit={6}
                        />
                    )}
                </Card>
            </section>
 

            {/* Tabbed records explorer */}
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
