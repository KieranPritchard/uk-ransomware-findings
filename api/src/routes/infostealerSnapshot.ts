import { Router, type NextFunction, type Request, type Response } from "express";
import { InfostealerSnapshot } from "../models/InfostealerSnapshot.js";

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