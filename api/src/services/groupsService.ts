import mongoose from "mongoose";
import { Victim } from "../models/Victims.js";
import { Group } from "../models/Group.js";

class GroupService{
    async getAll(){
        try {
            // Extracts all of the groups from the database
            const counts = await Victim.aggregate<{ _id: string; count: number }>([
                { $match: { country: "GB", group: { $type: "string" } } },
                { $group: { _id: "$group", count: { $sum: 1 } } },
            ]);
            const groupNames = counts.map(({ _id }) => _id);
            const groups = await Group.find({ name: { $in: groupNames } });
            const countByName = new Map(counts.map(({ _id, count }) => [_id, count]));

            // Sends back the groups (an empty list is a valid result)
            const allGroups = groups.map((group) => ({
                    ...group.toObject(),
                    victimCount: countByName.get(group.name) ?? 0,
                }))

            return allGroups
        } catch (error) {
            throw error
        }
    }
}

export const groupService = new GroupService()