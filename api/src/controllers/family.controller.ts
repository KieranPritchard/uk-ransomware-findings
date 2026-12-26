import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { familySchema } from "../schema/family.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { ResourceError } from "../services/resource.error.js";
import { familyService } from "../services/family.service.js";

export const familyController = {
    // Handles getting all of the families
    async list(_request: Request, response: Response, next: NextFunction) {
        try {
            const family = await familyService.list();
            return response.status(200).json({ family });
        } catch (error) {
            return next(error);
        }
    },

    // Handles getting one family
    async getById(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
        }

        try {
            const family = await familyService.getById(id);
            return response.status(200).json({ family });
        } catch (error) {
            if (error instanceof ResourceError) {
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles adding a family
    async create(request: Request, response: Response, next: NextFunction) {
        const result = familySchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const family = await familyService.create(result.data);

            request.log.info({ familyId: family.id }, "family created");
            return response.status(201).json({ family });
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ status: error.status }, "family creation rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles updating a family
    async update(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Family id is invalid"] } });
        }

        const result = familySchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const family = await familyService.update(id, result.data);

            request.log.info({ familyId: id }, "family updated");
            return response.status(200).json({ family });
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ familyId: id, status: error.status }, "family update rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles deleting a family
    async remove(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Family id is invalid"] } });
        }

        try {
            await familyService.remove(id);

            request.log.info({ familyId: id }, "family deleted");
            return response.sendStatus(204);
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ familyId: id, status: error.status }, "family deletion rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },
};