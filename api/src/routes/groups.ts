import { Router } from "express";
import { type NextFunction, type Request, type Response } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { Group } from "../models/Group.js";
import mongoose from "mongoose";

// Creates a new router
const router = Router()

// Handles getting all of the groups
router.get("/groups", requireAuth, async(request: Request, response: Response, next: NextFunction) => {
    // Validates if request data was provided
    const data = request.body
    if (data) {
        return response.status(422).json({ errors: "Route does not support data in the request body"});
    }

    try {
        // Extracts all of the groups from the database
        const groups = await Group.find({})
        if (!groups) {
            return response.status(422).json({ errors: "No groups found"});
        }

        // Sends back the groups
        return response.status(200).json({ groups: groups});
    } catch (error) {
        // Handles the error
        if (error instanceof mongoose.Error) {
            return response.status(422).json({ errors: error });
        }
        next(error)
    }
})