import axios from "axios";

export interface GroupRecord {
    _id: string;
    name: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface FamilyRecord {
    _id: string;
    snapshotId: string;
    victimId?: string;
    family: string;
    count?: number;
    sourceUpdatedAt?: string;
}

export interface SnapshotRecord {
    _id: string;
    sourceUpdatedAt?: string;
    createdAt?: string;
}

export interface SectorRecord {
    _id: string;
    name: string;
}

export interface VictimRecord {
    _id: string;
    name?: string;
    organization?: string;
    sectorId?: string;
    groupId?: string;
    discoveredAt?: string;
}

export interface DashboardSummary {
    groupsCount: number;
    victimsCount: number;
    familiesCount: number;
    snapshotsCount: number;
    sectorsCount: number;
}

export interface DashboardPayload {
    summary: DashboardSummary;
    groups: GroupRecord[];
    families: FamilyRecord[];
    snapshots: SnapshotRecord[];
    sectors: SectorRecord[];
    victims: VictimRecord[];
}

export const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL ?? "/api",
    timeout: 10_000,
    withCredentials: true,
});

export const dashboardApi = {
    getGroups: (signal?: AbortSignal) =>
        api.get<{ groups: GroupRecord[] }>("/groups", { signal }).then((r) => r.data.groups ?? []),
    getFamilies: (signal?: AbortSignal) =>
        api.get<{ family: FamilyRecord[] }>("/family", { signal }).then((r) => r.data.family ?? []),
    getSnapshots: (signal?: AbortSignal) =>
        api.get<{ snapshots: SnapshotRecord[] }>("/snapshots", { signal }).then((r) => r.data.snapshots ?? []),
    getSectors: (signal?: AbortSignal) =>
        api.get<{ sectors: SectorRecord[] }>("/sectors", { signal }).then((r) => r.data.sectors ?? []),
    getVictims: (signal?: AbortSignal) =>
        api.get<{ victims: VictimRecord[] }>("/victims", { signal }).then((r) => r.data.victims ?? []),
};

/**
 * Calls every available GET endpoint in parallel and builds the summary counts
 * from the returned arrays so partial failures still populate healthy sections.
 */
export async function fetchDashboardFromEndpoints(
    signal?: AbortSignal
): Promise<{
    data: DashboardPayload;
    errors: Partial<Record<"groups" | "families" | "snapshots" | "sectors" | "victims", unknown>>;
}> {
    const [groupsRes, familiesRes, snapshotsRes, sectorsRes, victimsRes] = await Promise.allSettled([
        dashboardApi.getGroups(signal),
        dashboardApi.getFamilies(signal),
        dashboardApi.getSnapshots(signal),
        dashboardApi.getSectors(signal),
        dashboardApi.getVictims(signal),
    ]);

    const errors: Partial<Record<"groups" | "families" | "snapshots" | "sectors" | "victims", unknown>> = {};

    const groups = groupsRes.status === "fulfilled" ? groupsRes.value : (errors.groups = groupsRes.reason, []);
    const families = familiesRes.status === "fulfilled" ? familiesRes.value : (errors.families = familiesRes.reason, []);
    const snapshots = snapshotsRes.status === "fulfilled" ? snapshotsRes.value : (errors.snapshots = snapshotsRes.reason, []);
    const sectors = sectorsRes.status === "fulfilled" ? sectorsRes.value : (errors.sectors = sectorsRes.reason, []);
    const victims = victimsRes.status === "fulfilled" ? victimsRes.value : (errors.victims = victimsRes.reason, []);

    return {
        data: {
            groups,
            families,
            snapshots,
            sectors,
            victims,
            summary: {
                groupsCount: groups.length,
                victimsCount: victims.length,
                familiesCount: families.length,
                snapshotsCount: snapshots.length,
                sectorsCount: sectors.length,
            },
        },
        errors,
    };
}
