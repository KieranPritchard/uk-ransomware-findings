import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { sectorSchema } from "../schema/sector.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { ResourceError } from "../services/resource.error.js";
import { sectorService } from "../services/sector.service.js";

export const sectorController = {
    // Handles getting all of the sectors
    async list(_request: Request, response: Response, next: NextFunction) {
        try {
            const sectors = await sectorService.list();
            return response.status(200).json({ sectors });
        } catch (error) {
            return next(error);
        }
    },

    // Handles getting one sector
    async getById(request: Request, response: Response, next: NextFunction) {
        const { id } = request.params;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Sector id is invalid"] } });
        }

        try {
            const sector = await sectorService.getById(id);
            return response.status(200).json({ sector });
        } catch (error) {
            if (error instanceof ResourceError) {
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles adding a sector
    async create(request: Request, response: Response, next: NextFunction) {
        const result = sectorSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const sector = await sectorService.create(result.data);

            request.log.info({ sectorId: sector.id }, "sector created");
            return response.status(201).json({ sector });
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ status: error.status }, "sector creation rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles updating a sector
    async update(request: Request, response: Response, next: NextFunction) {
        const { id } = request.params;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Sector id is invalid"] } });
        }

        const result = sectorSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const sector = await sectorService.update(id, result.data);

            request.log.info({ sectorId: id }, "sector updated");
            return response.status(200).json({ sector });
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ sectorId: id, status: error.status }, "sector update rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles deleting a sector
    async remove(request: Request, response: Response, next: NextFunction) {
        const { id } = request.params;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Sector id is invalid"] } });
        }

        try {
            await sectorService.remove(id);

            request.log.info({ sectorId: id }, "sector deleted");
            return response.sendStatus(204);
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ sectorId: id, status: error.status }, "sector deletion rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },
};