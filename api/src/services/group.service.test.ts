import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ResourceError } from "./resource.error.js";
import {GroupService, type GroupRepo } from "./group.service.js";

function makeFakeGroupRepo(): GroupRepo {
	const groups = [
		{ _id: "1", name: "LockBit", toObject: () => ({ _id: "1", name: "LockBit" }) },
		{ _id: "2", name: "ALPHV", toObject: () => ({ _id: "2", name: "ALPHV" }) },
	];
	const ukCounts = [{ _id: "LockBit", count: 3 }];

	return {
		aggregateUkVictimCounts() {
			return Promise.resolve(ukCounts) as never;
		},
		findGroupsByNames(names) {
			return groups.filter((g) => names.includes(g.name)) as never;
		},
		findGroupById(id) {
			return (groups.find((g) => g._id === id) ?? null) as never;
		},
		ukVictimExistsForGroup(groupName) {
			return Promise.resolve(
				ukCounts.some((c) => c._id === groupName) ? { _id: groupName } : null,
			) as never;
		},
		async createGroup(data) {
			const created = { _id: "3", ...data, toObject: () => ({ _id: "3", ...data }) };
			groups.push(created as never);
			return created as never;
		},
		updateGroupById(id, data) {
			const idx = groups.findIndex((g) => g._id === id);
			if (idx === -1) return null as never;
			const group = groups[idx];
			if (!group) return null as never;
			Object.assign(group, data);
			return group as never;
		},
		deleteGroupById(id) {
			const idx = groups.findIndex((g) => g._id === id);
			if (idx === -1) return Promise.resolve(null) as never;
			return Promise.resolve(groups.splice(idx, 1)[0]) as never;
		},
	};
}

describe("GroupService", () => {
	it("lists UK groups with victim counts", async () => {
		const service = new GroupService(makeFakeGroupRepo());
		const result = await service.list();
		assert.deepEqual(result, [{ _id: "1", name: "LockBit", victimCount: 3 }]);
	});

	it("throws 404 when group has no UK victims", async () => {
		const service = new GroupService(makeFakeGroupRepo());
		await assert.rejects(
			() => service.getById("2"),
			(err) => err instanceof ResourceError && err.status === 404,
		);
	});

	it("rejects getting a single group when an id is not provided", async () => {
		const service = new GroupService(makeFakeGroupRepo())
		await assert.rejects(
			() => service.getById(""),
			(err) => err instanceof ResourceError && err.status === 404,
		)
	})

	it("gets a single group when an id is provided", async () => {
		const service = new GroupService(makeFakeGroupRepo())
		await assert.doesNotReject(
			() => service.getById("1"),
			(err) => err instanceof ResourceError && err.status === 404,
		)
	})

	it("rejects creating a group when required input is not provided", async () => {
		const repo = makeFakeGroupRepo();
		const service = new GroupService(repo);
		await assert.rejects(
			() => service.create({ name: "" }),
			(err) => err instanceof ResourceError && err.status === 422,
		);
	});

	it("creates a group", async () => {
		const service = new GroupService(makeFakeGroupRepo());
		const created = await service.create({ name: "Play" });
		assert.equal(created.name, "Play");
	});

	it("rejects updating a group when required input is not provided", async () => {
		const service = new GroupService(makeFakeGroupRepo());
		await assert.rejects(
			() => service.update("", {name: ""}),
			(err) => err instanceof ResourceError && err.status === 422,
		)
	})

	it("updates a group when required input is provided", async () => {
		const service = new GroupService(makeFakeGroupRepo());
		await assert.doesNotReject(
			() => service.update("1", {name: "test"}),
			(err) => err instanceof ResourceError && err.status === 422,
		)
	})

	it("rejects deleting a group when required input is not provided", async () => {
		const service = new GroupService(makeFakeGroupRepo());
		await assert.rejects(
			() => service.remove(""),
			(err) => err instanceof ResourceError && err.status === 404,
		)
	})

	it("deleting a group when required input is provided", async () => {
		const service = new GroupService(makeFakeGroupRepo());
		await assert.doesNotReject(
			() => service.remove("1"),
			(err) => err instanceof ResourceError && err.status === 404,
		)
	})
});
