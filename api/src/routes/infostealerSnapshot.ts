import { Router, type NextFunction, type Request, type Response } from "express";
import { InfostealerSnapshot } from "../models/InfostealerSnapshot.js";
import mongoose from "mongoose";
import { snapshotSchema } from "../schema/snapshot.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { InfostealerFamily } from "../models/InforstealerFamily.js";
import { getUkVictimIds } from "../lib/ukVictimIds.js";
import { Victim } from "../models/Victims.js";

// Creates a new router
const router = Router();

// Handles getting all of the groups
router.get("/snapshots", async (request: Request, response: Response, next: NextFunction) => {
    try {
        // Extracts all of the groups from the database
        const victimIds = await getUkVictimIds();
        const snapshots = await InfostealerSnapshot.find({ victimId: { $in: victimIds } });

        // Sends back the groups (an empty list is a valid result)
        return response.status(200).json({ snapshots });
    } catch (error) {
        return next(error);
    }
});

// Handles getting one group
router.get("/snapshots/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
    }

    try {
        // Finds the group based on the id
        const victimIds = await getUkVictimIds();
        const snapshot = await InfostealerSnapshot.findOne({
            _id: id,
            victimId: { $in: victimIds },
        });
        if (!snapshot) {
            return response.status(404).json({ errors: { id: ["Group not found"] } });
        }

        // Returns the group
        return response.status(200).json({ snapshot });
    } catch (error) {
        return next(error);
    }
});

// Handles adding a group
router.post("/snapshots", async (request: Request, response: Response, next: NextFunction) => {
    // Validates the request body
    const result = snapshotSchema.safeParse(request.body ?? {});
    if (!result.success) {
        return response.status(422).json({ errors: formatZodErrors(result.error) });
    }

    // Stores the validated and normalised data
    const snapshotData = result.data;

    try {
        const victim = await Victim.exists({
            sourceId: snapshotData.victimId,
            country: "GB",
        });
        if (!victim) {
            return response.status(404).json({ errors: { victimId: ["UK victim not found"] } });
        }

        // Creates a new snapshot
        const newSnapshot = await InfostealerSnapshot.create(snapshotData);

        // Returns a response
        return response.status(201).json({ snapshot: newSnapshot });
    } catch (error) {
        // Handles mongoose validation errors
        if (error instanceof mongoose.Error.ValidationError) {
            return response.status(422).json({ errors: { form: ["Group details are invalid"] } });
        }
        return next(error);
    }
});

// Handles updating a group
router.put("/snapshots/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
    }

    // Validates the request body
    const result = snapshotSchema.safeParse(request.body ?? {});
    if (!result.success) {
        return response.status(422).json({ errors: formatZodErrors(result.error) });
    }

    // Stores the validated and normalised data
    try {
        const victim = await Victim.exists({
            sourceId: result.data.victimId,
            country: "GB",
        });
        if (!victim) {
            return response.status(404).json({ errors: { victimId: ["UK victim not found"] } });
        }

        // Updates the snapshot and returns the new version
        const updatedSnapshot = await InfostealerSnapshot.findByIdAndUpdate(
            id,
            result.data,
            { new: true, runValidators: true }
        );
        if (!updatedSnapshot) {
            return response.status(404).json({ errors: { id: ["Snapshot not found"] } });
        }

        // Returns a response
        return response.status(200).json({ snapshot: updatedSnapshot });
    } catch (error) {
        // Handles mongoose validation errors
        if (error instanceof mongoose.Error.ValidationError) {
            return response.status(422).json({ errors: { form: ["Group details are invalid"] } });
        }
        return next(error);
    }
});

// Handles deleting a snapshot
router.delete("/snapshots/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Snapshot id is invalid"] } });
    }

    try {
        // Deletes the snapshot
        const deletedSnapshot = await InfostealerSnapshot.findByIdAndDelete(id);
        if (!deletedSnapshot) {
            return response.status(404).json({ errors: { id: ["Snapshot not found"] } });
        }

        await InfostealerFamily.deleteMany({ snapshotId: id });

        // Returns a response with no content
        return response.sendStatus(204);
    } catch (error) {
        return next(error);
    }
});

export default router;
