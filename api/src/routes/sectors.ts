import { Router } from "express";
import { sectorController } from "../controllers/sector.controller.js";

const router = Router();

router.get("/sectors", sectorController.list);

router.get("/sectors/:id", sectorController.getById);

router.post("/sectors", sectorController.create);

router.put("/sectors/:id", sectorController.update);

router.delete("/sectors/:id", sectorController.remove);

export default router;
