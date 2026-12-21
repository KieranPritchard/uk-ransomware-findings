import { api } from "../api";

export interface SnapshotRow {
    id: string;
    family: string;
    source: string;
    credentials: number;
    capturedAt: string;
    status: "Queued" | "Indexed";
}

export interface GroupRow {
    id: string;
    name: string;
    aliases: string;
    activeVictims: number;
    lastSeen: string;
    status: "Synced" | "Monitoring";
}

export interface VictimRow {
    id: string;
    organization: string;
    sector: string;
    group: string;
    discoveredAt: string;
    status: "Live" | "Pending";
}

export interface FamilyRow {
    id: string;
    name: string;
    snapshots: number;
    share: string;
    lastSeen: string;
    status: "No alerts" | "Elevated";
}

export interface DashboardSummary {
    groupsCount: number;
    victimsCount: number;
    familiesCount: number;
    snapshotsCount: number;
    groupsDelta?: string;
    victimsDelta?: string;
    familiesDelta?: string;
    snapshotsDelta?: string;
}

export const dashboardApi = {
    getSummary: (signal?: AbortSignal) =>
        api.get<DashboardSummary>("/dashboard/summary", { signal }).then((r) => r.data),
    getSnapshots: (signal?: AbortSignal) =>
        api.get<SnapshotRow[]>("/snapshots", { signal }).then((r) => r.data),
    getGroups: (signal?: AbortSignal) =>
        api.get<GroupRow[]>("/groups", { signal }).then((r) => r.data),
    getVictims: (signal?: AbortSignal) =>
        api.get<VictimRow[]>("/victims", { signal }).then((r) => r.data),
    getFamilies: (signal?: AbortSignal) =>
        api.get<FamilyRow[]>("/families", { signal }).then((r) => r.data),
};
