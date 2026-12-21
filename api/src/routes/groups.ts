import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import { Group } from "../models/Group.js";
import { Victim } from "../models/Victims.js";
import { groupSchema } from "../schema/group.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";

// Creates a new router
const router = Router();

// Handles getting all of the groups
router.get("/groups", async (request: Request, response: Response, next: NextFunction) => {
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
        return response.status(200).json({
            groups: groups.map((group) => ({
                ...group.toObject(),
                victimCount: countByName.get(group.name) ?? 0,
            })),
        });
    } catch (error) {
        return next(error);
    }
});

// Handles getting one group
router.get("/groups/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
    }

    try {
        // Finds the group based on the id
        const group = await Group.findById(id);
        if (!group || !(await Victim.exists({ country: "GB", group: group.name }))) {
            return response.status(404).json({ errors: { id: ["Group not found"] } });
        }

        // Returns the group
        return response.status(200).json({ group });
    } catch (error) {
        return next(error);
    }
});

// Handles adding a group
router.post("/groups", async (request: Request, response: Response, next: NextFunction) => {
    // Validates the request body
    const result = groupSchema.safeParse(request.body ?? {});
    if (!result.success) {
        return response.status(422).json({ errors: formatZodErrors(result.error) });
    }

    // Stores the validated and normalised data
    const { name } = result.data;

    try {
        // Creates a new group
        const newGroup = await Group.create({ name });

        // Returns a response
        return response.status(201).json({ group: newGroup });
    } catch (error) {
        // Handles mongoose validation errors
        if (error instanceof mongoose.Error.ValidationError) {
            return response.status(422).json({ errors: { form: ["Group details are invalid"] } });
        }
        return next(error);
    }
});

// Handles updating a group
router.put("/groups/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
    }

    // Validates the request body
    const result = groupSchema.safeParse(request.body ?? {});
    if (!result.success) {
        return response.status(422).json({ errors: formatZodErrors(result.error) });
    }

    // Stores the validated and normalised data
    const { name } = result.data;

    try {
        // Updates the group and returns the new version
        const updatedGroup = await Group.findByIdAndUpdate(id, { name }, { new: true, runValidators: true });
        if (!updatedGroup) {
            return response.status(404).json({ errors: { id: ["Group not found"] } });
        }

        // Returns a response
        return response.status(200).json({ group: updatedGroup });
    } catch (error) {
        // Handles mongoose validation errors
        if (error instanceof mongoose.Error.ValidationError) {
            return response.status(422).json({ errors: { form: ["Group details are invalid"] } });
        }
        return next(error);
    }
});

// Handles deleting a group
router.delete("/groups/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
    }

    try {
        // Deletes the group
        const deletedGroup = await Group.findByIdAndDelete(id);
        if (!deletedGroup) {
            return response.status(404).json({ errors: { id: ["Group not found"] } });
        }

        // Returns a response with no content
        return response.sendStatus(204);
    } catch (error) {
        return next(error);
    }
});

export default router;