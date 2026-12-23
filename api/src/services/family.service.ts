// src/services/family.service.ts
import mongoose from "mongoose";
import { InfostealerFamily } from "../models/InforstealerFamily.js";
import { InfostealerSnapshot } from "../models/InfostealerSnapshot.js";
import { Victim } from "../models/Victims.js";
import { getUkVictimIds } from "../lib/ukVictimIds.js";
import { ResourceError } from "./resource.error.js";

export type FamilyInput = {
    snapshotId: string;
    victimId: string;
    family: string;
    count: number;
};

// Default repository wiring family operations to Mongoose models
export const defaultFamilyRepo = {
    getUkVictimIds: () => getUkVictimIds(),
    findFamiliesByVictimIds: (victimIds: string[]) => InfostealerFamily.find({ victimId: { $in: victimIds } }),
    findFamilyForUkVictims: (id: string, victimIds: string[]) => InfostealerFamily.findOne({ _id: id, victimId: { $in: victimIds } }),
    findSnapshotById: (snapshotId: string) => InfostealerSnapshot.findById(snapshotId),
    ukVictimExistsBySourceId: (victimId: string) => Victim.exists({ sourceId: victimId, country: "GB" }),
    createFamily: (data: FamilyInput & { sourceUpdatedAt: Date }) => InfostealerFamily.create(data),
    updateFamilyById: (id: string, data: FamilyInput & { sourceUpdatedAt: Date }) => InfostealerFamily.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
    deleteFamilyById: (id: string) => InfostealerFamily.findByIdAndDelete(id),
};

export type FamilyRepo = typeof defaultFamilyRepo;

export class FamilyService {
    private readonly repo: FamilyRepo;

    constructor(repo: FamilyRepo = defaultFamilyRepo) {
        this.repo = repo;
    }

    // Extracts all UK infostealer families
    async list() {
        const victimIds = await this.repo.getUkVictimIds();
        return this.repo.findFamiliesByVictimIds(victimIds);
    }

    // Finds one UK infostealer family by id
    async getById(id: string) {
        const victimIds = await this.repo.getUkVictimIds();
        
        const family = await this.repo.findFamilyForUkVictims(id, victimIds);
        if (!family) {
            throw new ResourceError(404, { errors: { id: ["Group not found"] } });
        }
        
        return family;
    }

    // Validates snapshot + UK victim ownership and creates a family record
    async create(input: FamilyInput) {
        const snapshot = await this.repo.findSnapshotById(input.snapshotId);
            if (!snapshot) {
            throw new ResourceError(404, { errors: { snapshotId: ["Snapshot not found"] } });
        }
        const victimExists = await this.repo.ukVictimExistsBySourceId(input.victimId);
            if (snapshot.victimId !== input.victimId || !victimExists) {
            throw new ResourceError(404, { errors: { victimId: ["UK victim not found"] } });
        }

        try {
            return await this.repo.createFamily({
                ...input,
                sourceUpdatedAt: snapshot.sourceUpdatedAt,
            });
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Family details are invalid"] } });
            }
            throw error;
        }
    }

    // Validates snapshot + UK victim ownership and updates a family record
    async update(id: string, input: FamilyInput) {
        const snapshot = await this.repo.findSnapshotById(input.snapshotId);
        if (!snapshot) {
            throw new ResourceError(404, { errors: { snapshotId: ["Snapshot not found"] } });
        }
        const victimExists = await this.repo.ukVictimExistsBySourceId(input.victimId);
        if (snapshot.victimId !== input.victimId || !victimExists) {
            throw new ResourceError(404, { errors: { victimId: ["UK victim not found"] } });
        }

        try {
            const updatedFamily = await this.repo.updateFamilyById(id, {
                ...input,
                sourceUpdatedAt: snapshot.sourceUpdatedAt,
            });
            if (!updatedFamily) {
                throw new ResourceError(404, { errors: { id: ["Family not found"] } });
            }
            return updatedFamily;
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Family details are invalid"] } });
            }
            throw error;
        }
    }

    // Deletes a family record
    async remove(id: string) {
        const deletedFamily = await this.repo.deleteFamilyById(id);
        if (!deletedFamily) {
            throw new ResourceError(404, { errors: { id: ["Family not found"] } });
        }
    }
}

export const familyService = new FamilyService();
