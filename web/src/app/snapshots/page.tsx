"use client"

import Badge from "@/components/ui/Badge";
import CustomDataTable from "@/components/ui/CustomDataTable";
import Table, { Column } from "@/components/ui/Table";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { SnapshotRecord } from "@/lib/api/dashboard";
import { SnapshotRow } from "@/types/HomePage";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

// Function to get groups
async function getSnapshots(signal?: AbortSignal): Promise<SnapshotRecord[]> {
    const r = await api.get<{ snapshots: SnapshotRecord[] }>("/snapshots", { signal });
    return r.data.snapshots ?? [];
}

export default function Page() {
    const [snapshots, setSnapshots] = useState<SnapshotRow[]>([]);

    // Brings in the routing
    const router = useRouter();
    const { user, loading } = useAuth<unknown>();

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

    // Checks if the user is logged in
    useEffect(() => {
        if (!loading && !user) router.replace("/login");
    }, [loading, user, router]);

    // Gets the snapshots
    useEffect(() => {
        getSnapshots().then((records) => {
            setSnapshots(records.map((snapshot) => ({
                id: snapshot._id,
                family: "Unknown",
                source: "API",
                credentials: 0,
                capturedAt: snapshot.sourceUpdatedAt ?? snapshot.createdAt ?? "Unknown",
                status: snapshot.sourceUpdatedAt ? "Indexed" : "Pending",
            })));
        });
    }, []);

    return (
        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
            {/* Page header & manual refresh trigger */}
            <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                            Infostealer Snapshots
                        </h1>
                    </div>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Threat intelligence overview across groups, victims, and infostealer telemetry.
                    </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                </div>
            </header>

            {/* Displays the table */}
            <section aria-label="Group data">
                <CustomDataTable
                    columns={snapshotColumns}
                    rows={snapshots}
                    getRowKey={(group) => group.id}
                />
            </section>
        </div>
    )
}