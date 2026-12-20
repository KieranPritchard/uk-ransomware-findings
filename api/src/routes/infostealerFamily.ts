import { Router, type NextFunction, type Request, type Response } from "express";

// Creates a new router
const router = Router()

router.get("/family", async (request: Request, response: Response, next: NextFunction) => {
    try {
        // Extracts all of the groups from the database
        const family = await Family.find({});

        // Sends back the groups (an empty list is a valid result)
        return response.status(200).json({ family });
    } catch (error) {
        return next(error);
    }
});