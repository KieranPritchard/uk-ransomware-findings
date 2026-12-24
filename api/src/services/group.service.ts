// src/services/group.service.ts
import mongoose from "mongoose";
import { Group } from "../models/group.model.js";
import { Victim } from "../models/victim.model.js";
import { ResourceError } from "./resource.error.js";
import { group } from "../types/group.js";

// Default repository wiring group operations to Mongoose models
export const defaultGroupRepo = {
    aggregateUkVictimCounts: () =>
        Victim.aggregate<{ _id: string; count: number }>([
        { $match: { country: "GB", group: { $type: "string" } } },
        { $group: { _id: "$group", count: { $sum: 1 } } },
        ]),
    findGroupsByNames: (names: string[]) => Group.find({ name: { $in: names } }),
    findGroupById: (id: string) => Group.findById(id),
    ukVictimExistsForGroup: (groupName: string) => Victim.exists({ country: "GB", group: groupName }),
    createGroup: (data: group) => Group.create(data),
    updateGroupById: (id: string, data: group) =>
        Group.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
    deleteGroupById: (id: string) => Group.findByIdAndDelete(id),
};

// Stores the group repo
export type GroupRepo = typeof defaultGroupRepo;

// Builds the group class
export class GroupService {
    // Stores the respository actions
    private readonly repo: GroupRepo;

    // Builds the class
    constructor(repo: GroupRepo = defaultGroupRepo) {
        this.repo = repo;
    }

  // Extracts all UK groups with victim counts
    async list() {
        const counts = await this.repo.aggregateUkVictimCounts();
        const groupNames = counts.map(({ _id }) => _id);
        const groups = await this.repo.findGroupsByNames(groupNames);
        const countByName = new Map(counts.map(({ _id, count }) => [_id, count]));

        return groups.map((group) => ({
            ...group.toObject(),
            victimCount: countByName.get(group.name) ?? 0,
        }));
    }

    // Finds one UK group by id
    async getById(id: string) {
        const group = await this.repo.findGroupById(id);
        if (!group || !(await this.repo.ukVictimExistsForGroup(group.name))) {
            throw new ResourceError(404, { errors: { id: ["Group not found"] } });
        }
        return group;
    }

    // Creates a new group
    async create(input: group) {
        if (!input?.name?.trim()) {
            throw new ResourceError(422, { errors: { form: ["Group details are invalid"] } });
        }
        try {
            return await this.repo.createGroup(input);
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Group details are invalid"] } });
            }
            throw error;
        }
    }

    // Updates a group and returns the new version
    async update(id: string, input: group) {
        if (!input?.name?.trim() || !id.trim()) {
            throw new ResourceError(422, { errors: { form: ["Group details are invalid"] } });
        }
        try {
            const updatedGroup = await this.repo.updateGroupById(id, input);
            if (!updatedGroup) {
                throw new ResourceError(404, { errors: { id: ["Group not found"] } });
            }
            return updatedGroup;
        } catch (error) {
            if (error instanceof mongoose.Error.ValidationError) {
                throw new ResourceError(422, { errors: { form: ["Group details are invalid"] } });
            }
            throw error;
        }
    }

    // Deletes a group
    async remove(id: string) {
        if (!id.trim) {
            throw new ResourceError(422, { errors: { form: ["Group details are invalid"] } });
        }
        try{
            const deletedGroup = await this.repo.deleteGroupById(id);
            if (!deletedGroup) {
                throw new ResourceError(404, { errors: { id: ["Group not found"] } });
            }
        } catch (error) {
            throw error;
        }
    }
}

export const groupService = new GroupService();