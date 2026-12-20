import { Router } from "express";
import { type NextFunction, type Request, type Response } from "express";
import { Group } from "../models/Group.js";
import mongoose from "mongoose";
import { groupSchema } from "../schema/group.schema.js";

// Creates a new router
const router = Router()

// Handles getting all of the groups
router.get("/groups", async(request: Request, response: Response, next: NextFunction) => {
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

// Handles getting one group
router.get("/groups/:id", async(request: Request, response: Response, next: NextFunction) => {
    try {
        // Stores the id from the request
        const { id } = request.params;
        if (!id) {
            return response.status(400).json({ error: "Group id is required" });
        }

        // Finds the group based on the id
        const group = await Group.findById(id)
        if (!group) {
            return response.status(404).json({ error: "Group is not found" });
        }

        // Returns the group
        return response.status(200).json({ group: group});
    } catch (error) {
        // Handles the error
        if (error instanceof mongoose.Error) {
            return response.status(422).json({ errors: error });
        }
        next(error);
    }
})

// Handles adding a group
router.post("/groups", async(request: Request, response: Response, next: NextFunction) => {
    // Validates if request data was provided
    const data = request.body
    if (!data) {
        return response.status(422).json({ errors: "Route requires data to be provided"});
    }

    // Validates the request body
    const result = groupSchema.safeParse(data)
    if (!result.success) {
        return response.status(422).json({ errors: result.error });
    }

    // Stores the validated and normalised data
    const {name} = result.data

    try {
        // Creates a new group
        const newGroup = Group.create({
            name: name
        })

        // returns a response
        return response.status(201).json({ newGroup: newGroup });
    } catch (error) {
        // Handles the error
        if (error instanceof mongoose.Error) {
            return response.status(422).json({ errors: error });
        }

        next(error)
    }
})

// Handles updating a group
router.put("/groups/:id", async(request: Request, response: Response, next: NextFunction) => {
    try {
        // Stores the id from the request
        const { id } = request.params;
        if (!id) {
            return response.status(400).json({ error: "Group id is required" });
        }

        // Validates if request data was provided
        const data = request.body
        if (!data) {
            return response.status(422).json({ errors: "Route requires data to be provided"});
        }

        // Validates the request body
        const result = groupSchema.safeParse(data)
        if (!result.success) {
            return response.status(422).json({ errors: result.error });
        }

        // Stores the validated and normalised data
        const {name} = result.data

        const updatedGroup = Group.findByIdAndUpdate(
            id, 
            { name: name },
            { new: true }
        )

        // returns a response
        return response.status(201).json({ updatedGroup: updatedGroup });
    } catch (error) {
        // Handles the error
        if (error instanceof mongoose.Error) {
            return response.status(422).json({ errors: error });
        }
        next(error)
    }
})

// Handles deleting of group
router.delete("/groups/:id", async(request: Request, response: Response, next: NextFunction) => {
    try {
        // Stores the id from the request
        const { id } = request.params;
        if (!id) {
            return response.status(400).json({ error: "Group id is required" });
        }

        const deletedGroup = Group.findByIdAndDelete(id)

        // returns a response
        return response.status(201).json({ deletedGroup: deletedGroup});
    } catch (error) {
        // Handles the error
        if (error instanceof mongoose.Error) {
            return response.status(422).json({ errors: error });
        }
        next(error)
    }
})