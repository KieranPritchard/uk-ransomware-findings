// src/controllers/snapshot.controller.ts
import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { snapshotSchema } from "../schema/snapshot.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { ResourceError } from "../services/resource.error.js";
import { snapshotService } from "../services/snapshot.service.js";

export const snapshotController = {
    // Handles getting all of the snapshots
    async list(_request: Request, response: Response, next: NextFunction) {
        try {
            const snapshots = await snapshotService.list();
            return response.status(200).json({ snapshots });
        } catch (error) {
            return next(error);
        }
    },

    // Handles getting one snapshot
    async getById(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
        }

        try {
            const snapshot = await snapshotService.getById(id);
            return response.status(200).json({ snapshot });
        } catch (error) {
            if (error instanceof ResourceError) {
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles adding a snapshot
    async create(request: Request, response: Response, next: NextFunction) {
        const result = snapshotSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const snapshot = await snapshotService.create(result.data);
            return response.status(201).json({ snapshot });
        } catch (error) {
            if (error instanceof ResourceError) {
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles updating a snapshot
    async update(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
        }

        const result = snapshotSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const snapshot = await snapshotService.update(id, result.data);
            return response.status(200).json({ snapshot });
        } catch (error) {
            if (error instanceof ResourceError) {
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles deleting a snapshot
    async remove(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (!mongoose.isValidObjectId(id) || typeof id !== "string") {
            return response.status(400).json({ errors: { id: ["Snapshot id is invalid"] } });
        }

        try {
            await snapshotService.remove(id);
            return response.sendStatus(204);
        } catch (error) {
            if (error instanceof ResourceError) {
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },
};
