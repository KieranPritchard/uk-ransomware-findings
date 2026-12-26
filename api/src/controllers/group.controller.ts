import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { groupSchema } from "../schema/group.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { ResourceError } from "../services/resource.error.js";
import { groupService } from "../services/group.service.js";

// Builds the group controller
export const groupController = {
    // Handles getting all of the groups
    async list(_request: Request, response: Response, next: NextFunction) {
        try {
            const groups = await groupService.list();
            return response.status(200).json({ groups });
        } catch (error) {
            return next(error);
        }
    },

    // Handles getting one group
    async getById(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
            return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
        }

        try {
            const group = await groupService.getById(id);
            return response.status(200).json({ group });
        } catch (error) {
            if (error instanceof ResourceError) {
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles adding a group
    async create(request: Request, response: Response, next: NextFunction) {
        const result = groupSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const group = await groupService.create(result.data);

            request.log.info({ groupId: group.id }, "group created");
            return response.status(201).json({ group });
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ status: error.status }, "group creation rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles updating a group
    async update(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
            return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
        }

        const result = groupSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        try {
            const group = await groupService.update(id, result.data);

            request.log.info({ groupId: id }, "group updated");
            return response.status(200).json({ group });
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ groupId: id, status: error.status }, "group update rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },

    // Handles deleting a group
    async remove(request: Request, response: Response, next: NextFunction) {
        const id = request.params.id;
        if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
            return response.status(400).json({ errors: { id: ["Group id is invalid"] } });
        }

        try {
            await groupService.remove(id);

            request.log.info({ groupId: id }, "group deleted");
            return response.sendStatus(204);
        } catch (error) {
            if (error instanceof ResourceError) {
                request.log.warn({ groupId: id, status: error.status }, "group deletion rejected");
                return response.status(error.status).json(error.payload);
            }
            return next(error);
        }
    },
};