import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SnapshotService, type SnapshotRepo } from "./snapshot.service.js";
import { ResourceError } from "./resource.error.js";

function makeFakeSnapshotRepo(): SnapshotRepo {
    const ukVictims = new Set(["vic_uk_1"]);
    const snapshots: Array<{ _id: string | undefined; victimId: string; [key: string]:unknown}> = [];
    const deletedCascades: string[] = [];

    return {
        getUkVictimIds() {
            return [...ukVictims] as never;
        },
        findSnapshotsByVictimIds(victimIds) {
            return snapshots.filter((s) => victimIds.includes(s.victimId)) as never;
        },
        findSnapshotForUkVictims(id, victimIds) {
            return (snapshots.find((s) => s._id === id && victimIds.includes(s.victimId)) ?? null) as never;
        },
        ukVictimExistsBySourceId(victimId) {
            return (ukVictims.has(victimId) ? { _id: victimId } : null) as never;
        },
        createSnapshot(data) {
            const doc = { _id: `snap_${snapshots.length + 1}`, ...data };
            snapshots.push(doc);
            return doc as never;
        },
        updateSnapshotById(id, data) {
            const idx = snapshots.findIndex((s) => s._id === id);
            if (idx === -1) return null as never;
            const existing = snapshots[idx];
            if (!existing) return null as never;
            snapshots[idx] = { ...existing, ...data, _id: existing._id };
            return snapshots[idx] as never;
        },
        deleteSnapshotById(id) {
            const idx = snapshots.findIndex((s) => s._id === id);
            if (idx === -1) return null as never;
            return snapshots.splice(idx, 1)[0] as never;
        },
        deleteFamiliesBySnapshotId(snapshotId) {
            deletedCascades.push(snapshotId);
            return { deletedCount: 1 } as never;
        },
    };
}

describe("SnapshotService", () => {
    it("rejects non-UK victim on create", async () => {
        const service = new SnapshotService(makeFakeSnapshotRepo());
        await assert.rejects(
        () => service.create({ victimId: "vic_us_9" }),
        (err) => err instanceof ResourceError && err.status === 404,
        );
    });

    it("creates and deletes a snapshot", async () => {
        const service = new SnapshotService(makeFakeSnapshotRepo());
        const created = await service.create({ victimId: "vic_uk_1" });
        await assert.doesNotReject(() => service.remove(String(created._id)));
    });
});
