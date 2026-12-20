import { Router, type NextFunction, type Request, type Response } from "express";
import { InfostealerSnapshot } from "../models/InfostealerSnapshot.js";
import mongoose from "mongoose";

// Creates a new router
const router = Router();

// Handles getting all of the groups
router.get("/snapshots", async (request: Request, response: Response, next: NextFunction) => {
    try {
        // Extracts all of the groups from the database
        const snapshots = await InfostealerSnapshot.find({});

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
        const snapshot = await InfostealerSnapshot.findById(id);
        if (!snapshot) {
            return response.status(404).json({ errors: { id: ["Group not found"] } });
        }

        // Returns the group
        return response.status(200).json({ snapshot });
    } catch (error) {
        return next(error);
    }
});