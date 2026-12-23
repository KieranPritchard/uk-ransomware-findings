// src/controllers/auth.controller.ts
import type { NextFunction, Request, Response } from "express";
import { registerSchema } from "../schema/register.schema.js";
import { loginSchema } from "../schema/login.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { AuthError, authService } from "../services/auth.service.js";

// Controller to handle the auth functions
export const authController = {
    // Function to handle the register function
    async register(req: Request, res: Response, next: NextFunction) {
        // Checks for data and parses it
        const parsed = registerSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(422).json({ errors: formatZodErrors(parsed.error) });
        }

        try {
            // Calls the register command and returns a response
            const result = await authService.register(parsed.data);
            return res.status(201).json(result);
        } catch (err) {
            // Handles any errors
            if (err instanceof AuthError) return res.status(err.status).json(err.payload);
            return next(err);
        }
    },

    // Function to handle the login function
    async login(req: Request, res: Response, next: NextFunction) {
        // Checks for data and parsing
        const parsed = loginSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(422).json({
                errors: { email: ["These credentials do not match our records."] },
            });
        }

        try {
            // Gets the result
            const result = await authService.login(parsed.data);
            return res.json(result);
        } catch (err) {
            if (err instanceof AuthError) return res.status(err.status).json(err.payload);
            return next(err);
        }
    },

    // Function to get the user data
    async me(req: Request, res: Response, next: NextFunction) {
        try {
            // Gets the user profile and returns it
            const profile = await authService.me(req.userId);
            return res.json(profile);
        } catch (err) {
            // Checks for errors
            if (err instanceof AuthError) return res.status(err.status).json(err.payload);
            return next(err);
        }
    },

    // Handles logging out
    async logout(req: Request, res: Response, next: NextFunction) {
        try {
            await authService.logout(req.authTokenId);
            return res.sendStatus(204);
        } catch (err) {
            return next(err);
        }
    },
};
