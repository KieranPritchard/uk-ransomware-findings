import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { VictimService, type VictimRepo } from "./victim.service.js";
import { ResourceError } from "./resource.error.js";

function makeFakeVictimRepo(): VictimRepo {
    const victims = [{ _id: "v_1", country: "GB", name: "Example NHS Trust" }];

    return {
        findUkVictims() {
            return victims.filter((v) => v.country === "GB") as never;
        },
        findUkVictimById(id) {
            return (victims.find((v) => v._id === id && v.country === "GB") ?? null) as never;
        },
        createVictim(data) {
            const doc = { _id: "v_2", ...data };
            victims.push(doc as never);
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
    };
}

describe("VictimService", () => {
    it("lists UK victims and throws 404 on unknown id", async () => {
        const service = new VictimService(makeFakeVictimRepo());
        assert.equal((await service.list()).length, 1);

        await assert.rejects(
            () => service.getById("nope"),
            (err) => err instanceof ResourceError && err.status === 404,
        );
    });
});
