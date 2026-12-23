import mongoose from "mongoose";
import { InfostealerSnapshot } from "../models/InfostealerSnapshot.js";
import { InfostealerFamily } from "../models/InforstealerFamily.js";
import { Victim } from "../models/Victims.js";
import { getUkVictimIds } from "../lib/ukVictimIds.js";
import { ResourceError } from "./resource.error.js";

export type SnapshotInput = {
    victimId: string;
    sourceUpdatedAt?: string | Date;
    [key: string]: unknown;
};

// Default repository wiring snapshot operations to Mongoose models
export const defaultSnapshotRepo = {
    getUkVictimIds: () => getUkVictimIds(),
    findSnapshotsByVictimIds: (victimIds: string[]) => InfostealerSnapshot.find({ victimId: { $in: victimIds } }),
    findSnapshotForUkVictims: (id: string, victimIds: string[]) => InfostealerSnapshot.findOne({ _id: id, victimId: { $in: victimIds } }),
    ukVictimExistsBySourceId: (victimId: string) => Victim.exists({ sourceId: victimId, country: "GB" }),
    createSnapshot: (data: SnapshotInput) => InfostealerSnapshot.create(data),
    updateSnapshotById: (id: string, data: SnapshotInput) => InfostealerSnapshot.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
    deleteSnapshotById: (id: string) => InfostealerSnapshot.findByIdAndDelete(id),
    deleteFamiliesBySnapshotId: (snapshotId: string) => InfostealerFamily.deleteMany({ snapshotId }),
};

export type SnapshotRepo = typeof defaultSnapshotRepo;

export class SnapshotService {
    private readonly repo: SnapshotRepo;

    constructor(repo: SnapshotRepo = defaultSnapshotRepo) {
        this.repo = repo;
    }

    // Extracts all UK snapshots
    async list() {
        const victimIds = await this.repo.getUkVictimIds();
        return this.repo.findSnapshotsByVictimIds(victimIds);
    }

    // Finds one UK snapshot by id
    async getById(id: string) {
        const victimIds = await this.repo.getUkVictimIds();
        
        const snapshot = await this.repo.findSnapshotForUkVictims(id, victimIds);
        if (!snapshot) {
        throw new ResourceError(404, { errors: { id: ["Group not found"] } });
        }
        
        return snapshot;
    }

    // Creates a new snapshot for an existing UK victim
    async create(input: SnapshotInput) {
        const victim = await this.repo.ukVictimExistsBySourceId(input.victimId);
        if (!victim) {
            throw new ResourceError(404, { errors: { victimId: ["UK victim not found"] } });
        }

        try {
            return await this.repo.createSnapshot(input);
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Group details are invalid"] } });
            }
            throw error;
        }
    }

    // Updates a snapshot and returns the new version
    async update(id: string, input: SnapshotInput) {
        const victim = await this.repo.ukVictimExistsBySourceId(input.victimId);
        if (!victim) {
            throw new ResourceError(404, { errors: { victimId: ["UK victim not found"] } });
        }

        try {
            const updatedSnapshot = await this.repo.updateSnapshotById(id, input);
            if (!updatedSnapshot) {
                throw new ResourceError(404, { errors: { id: ["Snapshot not found"] } });
            }
            return updatedSnapshot;
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Group details are invalid"] } });
            }
            throw error;
        }
    }

    // Deletes a snapshot and cascades deletion to its families
    async remove(id: string) {
        const deletedSnapshot = await this.repo.deleteSnapshotById(id);
            if (!deletedSnapshot) {
            throw new ResourceError(404, { errors: { id: ["Snapshot not found"] } });
        }
        await this.repo.deleteFamiliesBySnapshotId(id);
    }
}

export const snapshotService = new SnapshotService();
