import { describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { VictimService, type VictimRepo } from "./victim.service.js";
import { ResourceError } from "./resource.error.js";

function makeFakeVictimRepo(overrides: Partial<VictimRepo> = {}) {
	const victims: Array<{ _id: string; country: string; name: string; [key: string]: unknown }> = [
		{ _id: "v_1", country: "GB", name: "Example NHS Trust" },
	];

	const repo: VictimRepo = {
		findUkVictims() {
			return victims.filter((v) => v.country === "GB") as never;
		},
		findUkVictimById(id) {
			return (victims.find((v) => v._id === id && v.country === "GB") ?? null) as never;
		},
		createVictim(data) {
			const doc = { _id: `v_${victims.length + 1}`, ...data } as {
				_id: string;
				country: string;
				name: string;
				[key: string]: unknown;
			};
			victims.push(doc);
			return doc as never;
		},
		updateVictimById(id, data) {
			const idx = victims.findIndex((v) => v._id === id);
			if (idx === -1) return null as never;

			const existing = victims[idx];
			if (!existing) return null as never;

			victims[idx] = { ...existing, ...data, _id: existing._id };
			return victims[idx] as never;
		},
		deleteVictimById(id) {
			const idx = victims.findIndex((v) => v._id === id);
			if (idx === -1) return null as never;
			return victims.splice(idx, 1)[0] as never;
		},
		...overrides,
	};

	return { repo, victims };
}

function assertResourceError(err: unknown, expectedStatus: number): boolean {
	assert.ok(err instanceof ResourceError, `Expected ResourceError, got ${String(err)}`);
	assert.equal(err.status, expectedStatus);
	return true;
}

describe("VictimService", () => {
	it("lists UK victims", async () => {
		const { repo } = makeFakeVictimRepo();
		const service = new VictimService(repo);

		const result = await service.list();
		assert.equal(result.length, 1);
		assert.equal(result[0]?._id, "v_1");
	});

	it("gets a UK victim by id", async () => {
		const { repo } = makeFakeVictimRepo();
		const service = new VictimService(repo);

		const victim = await service.getById("v_1");
		assert.equal(victim.name, "Example NHS Trust");
	});

	it("throws 404 on unknown victim id", async () => {
		const { repo } = makeFakeVictimRepo();
		const service = new VictimService(repo);

		await assert.rejects(() => service.getById("nope"), (err) => assertResourceError(err, 404));
	});

	it("creates a victim", async () => {
		const { repo, victims } = makeFakeVictimRepo();
		const service = new VictimService(repo);

		const created = await service.create({ country: "GB", name: "Example Council" });
		assert.equal(created.name, "Example Council");
		assert.equal(victims.length, 2);
	});

	it("maps Mongoose ValidationError to 422 on create", async () => {
		const { repo } = makeFakeVictimRepo({
			async createVictim() {
				throw new mongoose.Error.ValidationError();
			},
		});
		const service = new VictimService(repo);

		await assert.rejects(
			() => service.create({ country: "GB", name: "" }),
			(err) => assertResourceError(err, 422),
		);
	});

	it("updates an existing victim", async () => {
		const { repo } = makeFakeVictimRepo();
		const service = new VictimService(repo);

		const updated = await service.update("v_1", { country: "GB", name: "Updated NHS Trust" });
		assert.equal(updated.name, "Updated NHS Trust");
	});

	it("throws 404 when updating a missing victim", async () => {
		const { repo } = makeFakeVictimRepo();
		const service = new VictimService(repo);

		await assert.rejects(
			() => service.update("missing", { country: "GB", name: "Updated" }),
			(err) => assertResourceError(err, 404),
		);
	});

	it("maps Mongoose ValidationError to 422 on update", async () => {
		const { repo } = makeFakeVictimRepo({
			updateVictimById() {
				throw new mongoose.Error.ValidationError();
			},
		});
		const service = new VictimService(repo);

		await assert.rejects(
			() => service.update("v_1", { country: "GB", name: "" }),
			(err) => assertResourceError(err, 422),
		);
	});

	it("deletes an existing victim", async () => {
		const { repo, victims } = makeFakeVictimRepo();
		const service = new VictimService(repo);

		await service.remove("v_1");
		assert.equal(victims.length, 0);
	});

	it("throws 404 when deleting a missing victim", async () => {
		const { repo } = makeFakeVictimRepo();
		const service = new VictimService(repo);

		await assert.rejects(() => service.remove("missing"), (err) => assertResourceError(err, 404));
	});
});
