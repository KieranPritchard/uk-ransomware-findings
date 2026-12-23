import { Router } from "express";
import { snapshotController } from "../controllers/snapshot.controller.js";

// Creates a new router
const router = Router();

// Handles getting all of the groups
router.get("/snapshots", snapshotController.list);

// Handles getting one group
router.get("/snapshots/:id", snapshotController.getById);

// Handles adding a group
router.post("/snapshots", snapshotController.create);

// Handles updating a group
router.put("/snapshots/:id", snapshotController.update);

// Handles deleting a snapshot
router.delete("/snapshots/:id", snapshotController.remove);

export default router;
