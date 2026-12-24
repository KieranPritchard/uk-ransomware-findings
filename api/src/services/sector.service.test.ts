import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SectorService, type SectorRepo } from "./sector.service.js";
import { ResourceError } from "./resource.error.js";
import { Assert } from "node:assert";

function makeFakeSectorRepo(): SectorRepo {
    const sectors = [{ _id: "sec_1", name: "Healthcare" }];
    const ukSectors = new Set(["Healthcare"]);

    return {
        findUkSectorNames() {
            return [...ukSectors] as never;
        },
        findSectorsByNames(names) {
            return sectors.filter((s) => names.includes(s.name)) as never;
        },
        findSectorById(id) {
            return (sectors.find((s) => s._id === id) ?? null) as never;
        },
        ukVictimExistsForSector(sectorName) {
            return (ukSectors.has(sectorName) ? { _id: sectorName } : null) as never;
        },
        createSector(data) {
            const doc = { _id: "sec_2", ...data };
            sectors.push(doc as never);
            return doc as never;
        },
        updateSectorById(id, data) {
            const idx = sectors.findIndex((s) => s._id === id);
            if (idx === -1) return null as never;
            
            const existing = sectors[idx];
            if (!existing) return null as never;

            sectors[idx] = { ...existing, ...data, _id: existing._id };
            return sectors[idx] as never;
        },
        deleteSectorById(id) {
            const idx = sectors.findIndex((s) => s._id === id);
            if (idx === -1) return null as never;
            return sectors.splice(idx, 1)[0] as never;
        },
    };
}

describe("SectorService", () => {
    it("lists sectors referenced by UK victims", async () => {
        const service = new SectorService(makeFakeSectorRepo());
        const list = await service.list();
        assert.equal(list.length, 1);
    });

    it("rejects getting a sector by id when required input is not provided", async () => {
        const service = new SectorService(makeFakeSectorRepo());
        assert.rejects(
            () => service.getById(""),
            (err) => err instanceof ResourceError && err.status === 404,
        )
    })

    it("rejects creating a sector when required input is not provided", async () => {
        const service = new SectorService(makeFakeSectorRepo());
        await assert.rejects(
            () => service.create({ name: "" }),
            (err) => err instanceof ResourceError && err.status === 422,
        );
    });

    it("creates a sector when required input is provided", async () => {
        const service = new SectorService(makeFakeSectorRepo());
        const created = await service.create({ name: "Play" });
        assert.equal(created.name, "Play");
    });

    it("rejects updating a sector when required input is not provided", async () => {
        const service = new SectorService(makeFakeSectorRepo());
        await assert.rejects(
            () => service.update("", {name: ""}),
            (err) => err instanceof ResourceError && err.status === 422,
        )
    })

    it("updates a sector when required input is provided", async () => {
        const service = new SectorService(makeFakeSectorRepo());
        await assert.doesNotReject(
            () => service.update("sec_1", {name: "test"}),
            (err) => err instanceof ResourceError && err.status === 422,
        )
    })

    it("rejects deleting a sector when required input is not provided", async () => {
        const service = new SectorService(makeFakeSectorRepo());
        await assert.rejects(
            () => service.remove(""),
            (err) => err instanceof ResourceError && err.status === 404,
        )
    })

    it("deleting a sector when required input is provided", async () => {
        const service = new SectorService(makeFakeSectorRepo());
        await assert.doesNotReject(
            () => service.remove("sec_1"),
            (err) => err instanceof ResourceError && err.status === 404,
        )
    })
});
