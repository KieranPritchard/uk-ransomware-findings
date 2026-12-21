import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import { Sector } from "../models/Sector.js";
import { Victim } from "../models/Victims.js";
import { sectorSchema } from "../schema/sector.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";

const router = Router();

router.get("/sectors", async (_request: Request, response: Response, next: NextFunction) => {
  try {
    const sectorNames = await Victim.distinct("sector", {
      country: "GB",
      sector: { $type: "string" },
    });
    const sectors = await Sector.find({ name: { $in: sectorNames } });
    return response.status(200).json({ sectors });
  } catch (error) {
    return next(error);
  }
});

router.get("/sectors/:id", async (request: Request, response: Response, next: NextFunction) => {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ errors: { id: ["Sector id is invalid"] } });
  }

  try {
    const sector = await Sector.findById(id);
    if (!sector || !(await Victim.exists({ country: "GB", sector: sector.name }))) {
      return response.status(404).json({ errors: { id: ["Sector not found"] } });
    }
    return response.status(200).json({ sector });
  } catch (error) {
    return next(error);
  }
});

router.post("/sectors", async (request: Request, response: Response, next: NextFunction) => {
  const result = sectorSchema.safeParse(request.body ?? {});
  if (!result.success) {
    return response.status(422).json({ errors: formatZodErrors(result.error) });
  }

  try {
    const sector = await Sector.create(result.data);
    return response.status(201).json({ sector });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(422).json({ errors: { form: ["Sector details are invalid"] } });
    }
    return next(error);
  }
});

router.put("/sectors/:id", async (request: Request, response: Response, next: NextFunction) => {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ errors: { id: ["Sector id is invalid"] } });
  }

  const result = sectorSchema.safeParse(request.body ?? {});
  if (!result.success) {
    return response.status(422).json({ errors: formatZodErrors(result.error) });
  }

  try {
    const sector = await Sector.findByIdAndUpdate(id, result.data, {
      new: true,
      runValidators: true,
    });
    if (!sector) {
      return response.status(404).json({ errors: { id: ["Sector not found"] } });
    }
    return response.status(200).json({ sector });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(422).json({ errors: { form: ["Sector details are invalid"] } });
    }
    return next(error);
  }
});

router.delete("/sectors/:id", async (request: Request, response: Response, next: NextFunction) => {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ errors: { id: ["Sector id is invalid"] } });
  }

  try {
    const sector = await Sector.findByIdAndDelete(id);
    if (!sector) {
      return response.status(404).json({ errors: { id: ["Sector not found"] } });
    }
    return response.sendStatus(204);
  } catch (error) {
    return next(error);
  }
});

export default router;
