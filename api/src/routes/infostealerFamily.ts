import { Router, type NextFunction, type Request, type Response } from "express";
import { InfostealerFamily } from "../models/InforstealerFamily.js";
import mongoose from "mongoose";
import { familySchema } from "../schema/family.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { InfostealerSnapshot } from "../models/InfostealerSnapshot.js";

// Creates a new router
const router = Router()

// Handles getting all of the families
router.get("/family", async (request: Request, response: Response, next: NextFunction) => {
    try {
        // Extracts all of the groups from the database
        const family = await InfostealerFamily.find({});

        // Sends back the groups (an empty list is a valid result)
        return response.status(200).json({ family });
    } catch (error) {
        return next(error);
    }
});

// Handles getting one family
router.get("/family/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
    }

    try {
        // Finds the group based on the id
        const family = await InfostealerFamily.findById(id);
        if (!family) {
            return response.status(404).json({ errors: { id: ["Group not found"] } });
        }

        // Returns the group
        return response.status(200).json({ family });
    } catch (error) {
        return next(error);
    }
});

// Handles adding a family
router.post("/family", async (request: Request, response: Response, next: NextFunction) => {
    // Validates the request body
    const result = familySchema.safeParse(request.body ?? {});
    if (!result.success) {
        return response.status(422).json({ errors: formatZodErrors(result.error) });
    }

    // Stores the validated and normalised data
    const { snapshotId, victimId, family, count } = result.data;

    try {
        const snapshot = await InfostealerSnapshot.findById(snapshotId);
        if (!snapshot) {
            return response.status(404).json({ errors: { snapshotId: ["Snapshot not found"] } });
        }

        // Creates a new infostealer family record
        const newFamily = await InfostealerFamily.create({
            snapshotId,
            victimId,
            family,
            count,
            sourceUpdatedAt: snapshot.sourceUpdatedAt,
        });

        // Returns a response
        return response.status(201).json({ family: newFamily });
    } catch (error) {
        // Handles mongoose validation errors
        if (error instanceof mongoose.Error.ValidationError) {
            return response.status(422).json({ errors: { form: ["Family details are invalid"] } });
        }
        return next(error);
    }
});

// Handles updating a group
router.put("/family/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Family id is invalid"] } });
    }

    // Validates the request body
    const result = familySchema.safeParse(request.body ?? {});
    if (!result.success) {
        return response.status(422).json({ errors: formatZodErrors(result.error) });
    }

    // Stores the validated and normalised data
    const { snapshotId, victimId, family, count } = result.data;

    try {
        const snapshot = await InfostealerSnapshot.findById(snapshotId);
        if (!snapshot) {
            return response.status(404).json({ errors: { snapshotId: ["Snapshot not found"] } });
        }

        // Updates the group and returns the new version
        const updatedFamily = await InfostealerFamily.findByIdAndUpdate(
            id,
            { snapshotId, victimId, family, count, sourceUpdatedAt: snapshot.sourceUpdatedAt },
            { new: true, runValidators: true }
        );
        if (!updatedFamily) {
            return response.status(404).json({ errors: { id: ["Family not found"] } });
        }

        // Returns a response
        return response.status(200).json({ family: updatedFamily });
    } catch (error) {
        // Handles mongoose validation errors
        if (error instanceof mongoose.Error.ValidationError) {
            return response.status(422).json({ errors: { form: ["Family details are invalid"] } });
        }
        return next(error);
    }
});

// Handles deleting a group
router.delete("/family/:id", async (request: Request, response: Response, next: NextFunction) => {
    // Stores the id from the request and checks it is a valid ObjectId
    const { id } = request.params;
    if (!mongoose.isValidObjectId(id)) {
        return response.status(400).json({ errors: { id: ["Family id is invalid"] } });
    }

    try {
        // Deletes the group
        const deletedFamily = await InfostealerFamily.findByIdAndDelete(id);
        if (!deletedFamily) {
            return response.status(404).json({ errors: { id: ["Family not found"] } });
        }

        // Returns a response with no content
        return response.sendStatus(204);
    } catch (error) {
        return next(error);
    }
});

export default router;