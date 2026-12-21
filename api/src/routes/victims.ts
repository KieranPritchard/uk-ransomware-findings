import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import { Victim } from "../models/Victims.js";
import { victimSchema } from "../schema/victim.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";

const router = Router();

router.get("/victims", async (_request: Request, response: Response, next: NextFunction) => {
  try {
    const victims = await Victim.find({ country: "GB" });
    return response.status(200).json({ victims });
  } catch (error) {
    return next(error);
  }
});

router.get("/victims/:id", async (request: Request, response: Response, next: NextFunction) => {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ errors: { id: ["Victim id is invalid"] } });
  }

  try {
    const victim = await Victim.findOne({ _id: id, country: "GB" });
    if (!victim) {
      return response.status(404).json({ errors: { id: ["Victim not found"] } });
    }
    return response.status(200).json({ victim });
  } catch (error) {
    return next(error);
  }
});

router.post("/victims", async (request: Request, response: Response, next: NextFunction) => {
  const result = victimSchema.safeParse(request.body ?? {});
  if (!result.success) {
    return response.status(422).json({ errors: formatZodErrors(result.error) });
  }

  try {
    const victim = await Victim.create(result.data);
    return response.status(201).json({ victim });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(422).json({ errors: { form: ["Victim details are invalid"] } });
    }
    return next(error);
  }
});

router.put("/victims/:id", async (request: Request, response: Response, next: NextFunction) => {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ errors: { id: ["Victim id is invalid"] } });
  }

  const result = victimSchema.safeParse(request.body ?? {});
  if (!result.success) {
    return response.status(422).json({ errors: formatZodErrors(result.error) });
  }

  try {
    const victim = await Victim.findByIdAndUpdate(id, result.data, {
      new: true,
      runValidators: true,
    });
    if (!victim) {
      return response.status(404).json({ errors: { id: ["Victim not found"] } });
    }
    return response.status(200).json({ victim });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(422).json({ errors: { form: ["Victim details are invalid"] } });
    }
    return next(error);
  }
});

router.delete("/victims/:id", async (request: Request, response: Response, next: NextFunction) => {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ errors: { id: ["Victim id is invalid"] } });
  }

  try {
    const victim = await Victim.findByIdAndDelete(id);
    if (!victim) {
      return response.status(404).json({ errors: { id: ["Victim not found"] } });
    }
    return response.sendStatus(204);
  } catch (error) {
    return next(error);
  }
});

export default router;
