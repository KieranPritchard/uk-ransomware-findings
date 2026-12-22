"use client"

import Badge from "@/components/ui/Badge";
import CustomDataTable from "@/components/ui/CustomDataTable";
import Table, { Column } from "@/components/ui/Table";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { FamilyRecord } from "@/lib/api/dashboard";
import { FamilyRow } from "@/types/HomePage";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

// Function to get groups
async function getFamilies(signal?: AbortSignal): Promise<FamilyRecord[]> {
    const r = await api.get<{ family: FamilyRecord[] }>("/family", { signal });
    return r.data.family ?? [];
}

export default function Page() {
    const [families, setFamilies] = useState<FamilyRow[]>([]);

    // Brings in the routing
    const router = useRouter();
    const { user, loading } = useAuth<unknown>();

    // Builds the family columns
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

    // Checks if the user is logged in
    useEffect(() => {
        if (!loading && !user) router.replace("/login");
    }, [loading, user, router]);

    // Gets the families
    useEffect(() => {
            getFamilies().then((records) => {
                setFamilies(records.map((family) => ({
                    id: family._id,
                    name: family.family,
                    snapshots: family.count ?? 0,
                    share: "—",
                    lastSeen: family.sourceUpdatedAt ?? "Unknown",
                    status: (family.count ?? 0) > 0 ? "Elevated" : "Stable",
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
                            Infostealer Families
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
                    columns={familyColumns}
                    rows={families}
                    getRowKey={(group) => group.id}
                />
            </section>
        </div>
    )
}