import { describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { SnapshotService, type SnapshotRepo } from "./snapshot.service.js";
import { ResourceError } from "./resource.error.js";

function makeFakeSnapshotRepo(overrides: Partial<SnapshotRepo> = {}) {
	const ukVictims = new Set(["vic_uk_1"]);
	const snapshots: Array<{ _id: string; victimId: string; [key: string]: unknown }> = [];
	const deletedCascades: string[] = [];

	const repo: SnapshotRepo = {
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
			const existing = snapshots[idx]!;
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
		...overrides,
	};

	return { repo, snapshots, deletedCascades };
}

function assertResourceError(err: unknown, expectedStatus: number): boolean {
	assert.ok(err instanceof ResourceError, `Expected ResourceError, got ${String(err)}`);
	assert.equal(err.status, expectedStatus);
	return true;
}

describe("SnapshotService", () => {
	it("lists snapshots for UK victims", async () => {
		const { repo } = makeFakeSnapshotRepo();
		const service = new SnapshotService(repo);

		await service.create({ victimId: "vic_uk_1", sourceUpdatedAt: "2026-12-01T00:00:00Z" });
		const result = await service.list();

		assert.equal(result.length, 1);
		assert.equal(result[0]?.victimId, "vic_uk_1");
	});

	it("gets a snapshot by id for a UK victim", async () => {
		const { repo } = makeFakeSnapshotRepo();
		const service = new SnapshotService(repo);

		const created = await service.create({ victimId: "vic_uk_1" });
		const found = await service.getById(String(created._id));

		assert.equal(found._id, created._id);
	});

	it("throws 404 when snapshot is not found for UK victims", async () => {
		const { repo } = makeFakeSnapshotRepo();
		const service = new SnapshotService(repo);

		await assert.rejects(() => service.getById("snap_missing"), (err) => assertResourceError(err, 404));
	});

	it("rejects non-UK victim on create", async () => {
		const { repo } = makeFakeSnapshotRepo();
		const service = new SnapshotService(repo);

		await assert.rejects(
			() => service.create({ victimId: "vic_us_9" }),
			(err) => assertResourceError(err, 404),
		);
	});

	it("maps Mongoose ValidationError to 422 on create", async () => {
		const { repo } = makeFakeSnapshotRepo({
			async createSnapshot() {
				throw new mongoose.Error.ValidationError();
			},
		});
		const service = new SnapshotService(repo);

		await assert.rejects(
			() => service.create({ victimId: "vic_uk_1" }),
			(err) => assertResourceError(err, 422),
		);
	});

	it("updates an existing snapshot for a UK victim", async () => {
		const { repo } = makeFakeSnapshotRepo();
		const service = new SnapshotService(repo);

		const created = await service.create({ victimId: "vic_uk_1", sourceUpdatedAt: "2026-12-01T00:00:00Z" });
		const updated = await service.update(String(created._id), {
			victimId: "vic_uk_1",
			sourceUpdatedAt: "2026-12-02T00:00:00Z",
		});

		assert.equal(updated.victimId, "vic_uk_1");
		assert.equal(updated.sourceUpdatedAt, "2026-12-02T00:00:00Z");
	});

	it("throws 404 when updating with non-UK victim or missing snapshot", async () => {
		const { repo } = makeFakeSnapshotRepo();
		const service = new SnapshotService(repo);

		await assert.rejects(
			() => service.update("snap_1", { victimId: "vic_us_9" }),
			(err) => assertResourceError(err, 404),
		);
		await assert.rejects(
			() => service.update("snap_missing", { victimId: "vic_uk_1" }),
			(err) => assertResourceError(err, 404),
		);
	});

	it("maps Mongoose ValidationError to 422 on update", async () => {
		const { repo } = makeFakeSnapshotRepo({
			updateSnapshotById() {
				throw new mongoose.Error.ValidationError();
			},
		});
		const service = new SnapshotService(repo);

		await assert.rejects(
			() => service.update("snap_1", { victimId: "vic_uk_1" }),
			(err) => assertResourceError(err, 422),
		);
	});

	it("deletes a snapshot and cascades deletion to its families", async () => {
		const { repo, snapshots, deletedCascades } = makeFakeSnapshotRepo();
		const service = new SnapshotService(repo);

		const created = await service.create({ victimId: "vic_uk_1" });
		await service.remove(String(created._id));

		assert.equal(snapshots.length, 0);
		assert.deepEqual(deletedCascades, [String(created._id)]);
	});

	it("throws 404 when removing a missing snapshot", async () => {
		const { repo, deletedCascades } = makeFakeSnapshotRepo();
		const service = new SnapshotService(repo);

		await assert.rejects(() => service.remove("snap_missing"), (err) => assertResourceError(err, 404));
		assert.deepEqual(deletedCascades, []);
	});
});
