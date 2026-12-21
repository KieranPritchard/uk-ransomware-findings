"use client"

import Table, { Column } from "@/components/ui/Table";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { SectorRecord } from "@/lib/api/dashboard";
import { useTheme } from "@/theme/ThemeProvider";
import { SectorRow } from "@/types/HomePage";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

// Function to get groups
async function getSectors(signal?: AbortSignal): Promise<SectorRecord[]> {
    const r = await api.get<{ groups: SectorRecord[] }>("/sectors", { signal });
    return r.data.groups ?? [];
}

export default function Page() {
    const { a } = useTheme();
    const [sectors, setSectors] = useState<SectorRow[]>([]);

    // Brings in the routing
    const router = useRouter();
    const { user, loading } = useAuth<unknown>();

    // Checks if the user is logged in
    useEffect(() => {
        if (!loading && !user) router.replace("/login");
    }, [loading, user, router]);

    // Gets the group columns 
    const sectorColumns: Column<SectorRow>[] = useMemo(
        () => [
            { key: "name", header: "Sector" },
        ],
        []
    );

    // Gets the sectors from the database
    useEffect(() => {
        getSectors().then((records) => {
            setSectors(records.map((record) => ({
                id: record._id,
                name: record.name,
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
                            Sectors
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
                <Table
                    columns={sectorColumns}
                    rows={sectors}
                    getRowKey={(group) => group.id}
                />
            </section>
        </div>
    )
}