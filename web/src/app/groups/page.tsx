"use client"

import Badge from "@/components/ui/Badge";
import CustomDataTable from "@/components/ui/CustomDataTable";
import Table, { Column } from "@/components/ui/Table";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { GroupRecord } from "@/lib/api/dashboard";
import { GroupRow } from "@/types/HomePage";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

// Function to get groups
async function getGroups(signal?: AbortSignal): Promise<GroupRecord[]> {
    const r = await api.get<{ groups: GroupRecord[] }>("/groups", { signal });
    return r.data.groups ?? [];
}

export default function Page() {
    const [groups, setGroups] = useState<GroupRow[]>([]);

    // Brings in the routing
    const router = useRouter();
    const { user, loading } = useAuth<unknown>();

    // Gets the group columns 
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

    // Checks if the user is logged in
    useEffect(() => {
        if (!loading && !user) router.replace("/login");
    }, [loading, user, router]);

    useEffect(() => {
        getGroups().then((records) => {
            setGroups(records.map((group) => ({
            id: group._id,
            name: group.name,
            aliases: "",
            activeVictims: group.victimCount ?? 0,
            lastSeen: group.updatedAt ?? group.createdAt ?? "Unknown",
            status: "Synced",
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
                            Groups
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
                    columns={groupColumns}
                    rows={groups}
                    getRowKey={(group) => group.id}
                />
            </section>
        </div>
    )
}