import mongoose from "mongoose";
import { Victim } from "../models/victim.model.js";
import { ResourceError } from "./resource.error.js";

// Default repository wiring victim operations to Mongoose models
export const defaultVictimRepo = {
    findUkVictims: () => Victim.find({ country: "GB" }),
    findUkVictimById: (id: string) => Victim.findOne({ _id: id, country: "GB" }),
    createVictim: (data: Record<string, unknown>) => Victim.create(data),
    updateVictimById: (id: string, data: Record<string, unknown>) => Victim.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
    deleteVictimById: (id: string) => Victim.findByIdAndDelete(id),
};

export type VictimRepo = typeof defaultVictimRepo;

export class VictimService {
    private readonly repo: VictimRepo;

    constructor(repo: VictimRepo = defaultVictimRepo) {
        this.repo = repo;
    }

    // Extracts all UK victims
    async list() {
        return this.repo.findUkVictims();
    }

    // Finds one UK victim by id
    async getById(id: string) {
        const victim = await this.repo.findUkVictimById(id);
        if (!victim) {
            throw new ResourceError(404, { errors: { id: ["Victim not found"] } });
        }
        return victim;
    }

    // Creates a new victim record
    async create(input: Record<string, unknown>) {
        try {
            return await this.repo.createVictim(input);
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Victim details are invalid"] } });
            }
            throw error;
        }
    }

    // Updates a victim record and returns the new version
    async update(id: string, input: Record<string, unknown>) {
        try {
            const victim = await this.repo.updateVictimById(id, input);
            if (!victim) {
                throw new ResourceError(404, { errors: { id: ["Victim not found"] } });
            }
            return victim;
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Victim details are invalid"] } });
            }
            throw error;
        }
    }

    // Deletes a victim record
    async remove(id: string) {
        const victim = await this.repo.deleteVictimById(id);
        if (!victim) {
            throw new ResourceError(404, { errors: { id: ["Victim not found"] } });
        }
    }
}

export const victimService = new VictimService();
