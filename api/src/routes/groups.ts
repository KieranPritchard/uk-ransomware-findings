import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import { Group } from "../models/Group.js";
import { Victim } from "../models/Victims.js";
import { groupSchema } from "../schema/group.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { groupController } from "../controllers/groupController.js";

// Creates a new router
const router = Router();

// Handles getting all of the groups
router.get("/groups", groupController.list);

// Handles getting one group
router.get("/groups/:id", groupController.getById);

// Handles adding a group
router.post("/groups", groupController.create);

// Handles updating a group
router.put("/groups/:id", groupController.update);

// Handles deleting a group
router.delete("/groups/:id", groupController.remove);

export default router;