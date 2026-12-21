export interface DashboardSummary {
    groupsCount: number;
    groupsDelta: string;
    victimsCount: number;
    victimsDelta: string;
    familiesCount: number;
    familiesDelta: string;
    snapshotsCount: number;
    snapshotsDelta: string;
}

export interface SnapshotRow {
    id: string | number;
    family: string;
    source: string;
    credentials: number;
    capturedAt: string;
    status: "Indexed" | "Pending";
}

export interface GroupRow {
    id: string | number;
    name: string;
    aliases: string;
    activeVictims: number;
    lastSeen: string;
    status: "Synced" | "Stale";
}

export interface SectorRow {
    id: string | number;
    name: string;
}

export interface VictimRow {
    id: string | number;
    organization: string;
    sector: string;
    group: string;
    discoveredAt: string;
    status: "Live" | "Monitoring";
}

export interface FamilyRow {
    id: string | number;
    name: string;
    snapshots: number;
    share: string;
    lastSeen: string;
    status: "Elevated" | "Stable";
}