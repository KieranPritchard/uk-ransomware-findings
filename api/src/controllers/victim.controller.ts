// src/controllers/victim.controller.ts
import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { victimSchema } from "../schema/victim.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { ResourceError } from "../services/resource.error.js";
import { victimService } from "../services/victim.service.js";

export const victimController = {
    // Handles getting all of the victims
    async list(_request: Request, response: Response, next: NextFunction) {
        try {
            const victims = await victimService.list();
            return response.status(200).json({ victims });
        } catch (error) {
            return next(error);
        }
    },

    // Handles getting one victim
    async getById(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Victim id is invalid"] } });
        }

        try {
            const victim = await victimService.getById(id);
            return response.status(200).json({ victim });
        } catch (error) {
            if (error instanceof ResourceError) {
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles adding a victim
    async create(request: Request, response: Response, next: NextFunction) {
        const result = victimSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const victim = await victimService.create(result.data);

            request.log.info({ victimId: victim.id }, "victim created");
            return response.status(201).json({ victim });
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ status: error.status }, "victim creation rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles updating a victim
    async update(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Victim id is invalid"] } });
        }

        const result = victimSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const victim = await victimService.update(id, result.data);

            request.log.info({ victimId: id }, "victim updated");
            return response.status(200).json({ victim });
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ victimId: id, status: error.status }, "victim update rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles deleting a victim
    async remove(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Victim id is invalid"] } });
        }

        try {
            await victimService.remove(id);

            request.log.info({ victimId: id }, "victim deleted");
            return response.sendStatus(204);
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ victimId: id, status: error.status }, "victim deletion rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },
};