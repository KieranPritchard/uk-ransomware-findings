import mongoose from "mongoose";
import { Sector } from "../models/sector.model.js";
import { Victim } from "../models/victim.model.js";
import { ResourceError } from "./resource.error.js";

// Default repository wiring sector operations to Mongoose models
export const defaultSectorRepo = {
    findUkSectorNames: () => Victim.distinct("sector", { country: "GB", sector: { $type: "string" } }),
    findSectorsByNames: (names: string[]) => Sector.find({ name: { $in: names } }),
    findSectorById: (id: string) => Sector.findById(id),
    ukVictimExistsForSector: (sectorName: string) => Victim.exists({ country: "GB", sector: sectorName }),
    createSector: (data: Record<string, unknown>) => Sector.create(data),
    updateSectorById: (id: string, data: Record<string, unknown>) => Sector.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
    deleteSectorById: (id: string) => Sector.findByIdAndDelete(id),
};

export type SectorRepo = typeof defaultSectorRepo;

export class SectorService {
    private readonly repo: SectorRepo;

    constructor(repo: SectorRepo = defaultSectorRepo) {
        this.repo = repo;
    }

    // Extracts all sectors referenced by UK victims
    async list() {
        const sectorNames = await this.repo.findUkSectorNames();
        return this.repo.findSectorsByNames(sectorNames);
    }

    // Finds one UK sector by id
    async getById(id: string) {
        const sector = await this.repo.findSectorById(id);
        if (!sector || !(await this.repo.ukVictimExistsForSector(sector.name))) {
            throw new ResourceError(404, { errors: { id: ["Sector not found"] } });
        }
        return sector;
    }

    // Creates a new sector
    async create(input: Record<string, unknown>) {
        if (!input.name) {
            throw new ResourceError(422, { errors: { id: ["Sector not found"] } });
        }

        try {
            return await this.repo.createSector(input);
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Sector details are invalid"] } });
            }
            throw error;
        }
    }

    // Updates a sector and returns the new version
    async update(id: string, input: Record<string, unknown>) {
        if (!id.trim() || !input.name) {
            throw new ResourceError(422, { errors: { id: ["Sector not found"] } });
        }

        try {
            const sector = await this.repo.updateSectorById(id, input);
            if (!sector) {
                throw new ResourceError(404, { errors: { id: ["Sector not found"] } });
            }
            return sector;
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Sector details are invalid"] } });
            }
            throw error;
        }
    }

    // Deletes a sector
    async remove(id: string) {
        const sector = await this.repo.deleteSectorById(id);
        if (!sector) {
            throw new ResourceError(404, { errors: { id: ["Sector not found"] } });
        }
    }
}

export const sectorService = new SectorService();
