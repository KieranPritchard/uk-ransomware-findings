import { Router } from "express";
import { victimController } from "../controllers/victim.controller.js";

const router = Router();

router.get("/victims", victimController.list);

router.get("/victims/:id", victimController.getById);

router.post("/victims", victimController.create);

router.put("/victims/:id", victimController.update);

router.delete("/victims/:id", victimController.remove);

export default router;
