import { Router } from "express";
import { familyController } from "../controllers/family.controller.js";

// Creates a new router
const router = Router()

// Handles getting all of the families
router.get("/family", familyController.list);

// Handles getting one family
router.get("/family/:id", familyController.getById);

// Handles adding a family
router.post("/family", familyController.create);

// Handles updating a group
router.put("/family/:id", familyController.update);

// Handles deleting a group
router.delete("/family/:id", familyController.remove);

export default router;