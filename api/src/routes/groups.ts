import { Router} from "express";
import { groupController } from "../controllers/group.controller.js";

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