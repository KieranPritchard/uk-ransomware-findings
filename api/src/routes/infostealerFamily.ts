import { Router, type NextFunction, type Request, type Response } from "express";
import { InfostealerFamily } from "../models/InforstealerFamily.js";

// Creates a new router
const router = Router()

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