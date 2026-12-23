import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { FamilyService, type FamilyRepo } from "./family.service.js";
import { ResourceError } from "./resource.error.js";

function makeFakeFamilyRepo(): FamilyRepo {
    const snapshots = new Map<string, { victimId: string; sourceUpdatedAt: string }>([
        ["snap_1", { victimId: "vic_uk_1", sourceUpdatedAt: "2026-12-01T00:00:00Z" }],
    ]);
    const ukVictims = new Set(["vic_uk_1"]);
    const families: Array<{ _id: string; victimId: string; [key: string]: unknown }> = [];

    return {
        getUkVictimIds() {
            return [...ukVictims] as never;
        },
        findFamiliesByVictimIds(victimIds) {
            return families.filter((f) => victimIds.includes(f.victimId)) as never;
        },
        findFamilyForUkVictims(id, victimIds) {
            return (families.find((f) => f._id === id && victimIds.includes(f.victimId)) ?? null) as never;
        },
        findSnapshotById(snapshotId) {
            return (snapshots.get(snapshotId) ?? null) as never;
        },
        ukVictimExistsBySourceId(victimId) {
            return (ukVictims.has(victimId) ? { _id: victimId } : null) as never;
        },
        createFamily(data) {
            const doc = { _id: `fam_${families.length + 1}`, ...data };
            families.push(doc);
            return doc as never;
        },
        updateFamilyById(id, data) {
            const idx = families.findIndex((f) => f._id === id);
            if (idx === -1) return null as never;

            const existing = families[idx];
            if (!existing) return null as never;
            
            families[idx] = { ...existing, ...data, _id: existing._id };
            return families[idx] as never;
        },
        deleteFamilyById(id) {
            const idx = families.findIndex((f) => f._id === id);
            if (idx === -1) return null as never;
            return families.splice(idx, 1)[0] as never;
        },
    };
}

describe("FamilyService", () => {
    it("rejects creation when snapshot victimId does not match input", async () => {
        const service = new FamilyService(makeFakeFamilyRepo());
        await assert.rejects(
            () =>
                service.create({
                    snapshotId: "snap_1",
                    victimId: "other_victim",
                    family: "RedLine",
                    count: 4,
                }),
            (err) => err instanceof ResourceError && err.status === 404,
        );
    });

    it("creates and lists a family for a UK victim", async () => {
        const service = new FamilyService(makeFakeFamilyRepo());
        const created = await service.create({
            snapshotId: "snap_1",
            victimId: "vic_uk_1",
            family: "Lumma",
            count: 2,
        });
        assert.equal(created.sourceUpdatedAt, "2026-12-01T00:00:00Z");

        const list = await service.list();
        assert.equal(list.length, 1);
    });
});
