"use client"

import Badge from "@/components/ui/Badge";
import CustomDataTable from "@/components/ui/CustomDataTable";
import Table, { Column } from "@/components/ui/Table";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { VictimRecord } from "@/lib/api/dashboard";
import { VictimRow } from "@/types/HomePage";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

async function getVictims(signal?: AbortSignal): Promise<VictimRecord[]> {
    const r = await api.get<{ victims: VictimRecord[] }>("/victims", { signal });
    return r.data.victims ?? [];
}

export default function Page() {
    const [victims, setVictims] = useState<VictimRow[]>([])
    const [loadError, setLoadError] = useState<string | null>(null);

    // Brings in the routing
    const router = useRouter();
    const { user, loading } = useAuth<unknown>();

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

    // Checks if the user is logged in
    useEffect(() => {
        if (!loading && !user) router.replace("/login");
    }, [loading, user, router]);

    useEffect(() => {
        const controller = new AbortController();
        void getVictims(controller.signal)
            .then((records) => {
                setVictims(records.map((victim) => ({
                    id: victim._id,
                    organization: victim.organization ?? victim.name ?? "Unknown",
                    sector: victim.sector ?? "Unknown",
                    group: victim.group ?? "Unknown",
                    discoveredAt: victim.discoveredAt ?? "Unknown",
                    status: "Live",
                })));
                setLoadError(null);
            })
            .catch((error: unknown) => {
                if (!controller.signal.aborted) {
                    setLoadError(error instanceof Error ? error.message : "Unable to load UK victims.");
                }
            });

        return () => controller.abort();
    }, []);

    return (
        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
            {/* Page header & manual refresh trigger */}
            <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                            UK Victims
                        </h1>
                    </div>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Ransomware disclosures affecting organizations in the United Kingdom.
                    </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                </div>
            </header>

            {/* Displays the table */}
            <section aria-label="Group data">
                {loadError && <p role="alert" className="mb-3 text-sm text-red-600">{loadError}</p>}
                <CustomDataTable
                    columns={victimColumns}
                    rows={victims}
                    getRowKey={(group) => group.id}
                />
            </section>
        </div>
    )
}