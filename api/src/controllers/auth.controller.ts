import type { NextFunction, Request, Response } from "express";
import { registerSchema } from "../schema/register.schema.js";
import { loginSchema } from "../schema/login.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { AuthError, authService } from "../services/auth.service.js";
import { forgotPasswordSchema, resetPasswordSchema } from "../schema/passwordReset.schema.js";
import { deleteAccountSchema } from "../schema/deleteAccount.schema.js";
import z from "zod";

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
            
            req.log.info({ userId: result.user.id }, 'user registered');
            return res.status(201).json(result);
        } catch (err) {
            // Handles any errors
            if (err instanceof AuthError) return res.status(err.status).json(err.payload);
            
            req.log.warn({ error: err }, 'registration rejected');
            return next(err);
        }
    },

    async verifyEmail(req: Request, res: Response, next: NextFunction) {
        const parsed = z.object({ token: z.string().min(1) }).safeParse(req.body);
        if (!parsed.success) return void res.status(422).json({ message: "Invalid link" });

        try {
            await authService.verifyEmail(parsed.data.token);
            res.json({ message: "Email verified" });
        } catch (error) {
            next(error);
        }
    },

    async resendVerification(req: Request, res: Response, next: NextFunction) {
        const parsed = z.object({ email: z.string().trim().pipe(z.email()) }).safeParse(req.body);
        if (!parsed.success) return void res.status(422).json({ message: "A valid email is required" });

        try {
            await authService.resendVerification(parsed.data.email);
            res.json({ message: "If that account needs verifying, we've sent a link" });
        } catch (error) {
            next(error);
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
            
            req.log.info({ userId: result.user.id }, 'user logged in');
            return res.json(result);
        } catch (err) {
            if (err instanceof AuthError) {
                req.log.warn({ reason: 'auth_rejected', status: err.status }, 'login failed'); 
                return res.status(err.status).json(err.payload);
            }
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
            if (err instanceof AuthError) {
                req.log.warn({ reason: 'auth_rejected', status: err.status }, 'session token expired'); 
                return res.status(err.status).json(err.payload);
            }
            return next(err);
        }
    },

    // Returns a portable copy of the signed-in user's account data
    async exportAccount(req: Request, res: Response, next: NextFunction) {
        try {
            const data = await authService.exportAccount(req.userId);
            res.setHeader("Content-Disposition", 'attachment; filename="account-data.json"');
            return res.json(data);
        } catch (err) {
            if (err instanceof AuthError) {
                req.log.warn({ reason: "auth_rejected", status: err.status }, "account export rejected");
                return res.status(err.status).json(err.payload);
            }
            return next(err);
        }
    },

    // Handles logging out
    async logout(req: Request, res: Response, next: NextFunction) {
        try {
            await authService.logout(req.authTokenId);

            req.log.info({ tokenId: req.authTokenId }, 'user logged out');
            return res.sendStatus(204);
        } catch (err) {
            return next(err);
        }
    },

    // Handles requesting a password reset link
    forgotPassword(req: Request, res: Response) {
        const parsed = forgotPasswordSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(422).json({ errors: formatZodErrors(parsed.error) });
        }

        // Sends the same reply before looking up the account
        res.json({ message: "If that account exists, we've sent a reset link." });
        req.log.info('password reset requested');

        void authService.requestPasswordReset(parsed.data.email).catch((err) => {
            req.log.error({ err }, 'password reset request failed');
        });
    },

    // Handles setting the new password
    async resetPassword(req: Request, res: Response, next: NextFunction) {
        const parsed = resetPasswordSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(422).json({ errors: formatZodErrors(parsed.error) });
        }

        try {
            const result = await authService.resetPassword(parsed.data);

            req.log.info('password reset completed');
            return res.json(result);
        } catch (err) {
            if (err instanceof AuthError) {
                req.log.warn({ status: err.status }, 'password reset rejected');
                return res.status(err.status).json(err.payload);
            }

            return next(err);
        }
    },

    async deleteAccount(req: Request, res: Response, next: NextFunction) {
        const parsed = deleteAccountSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(422).json({ errors: formatZodErrors(parsed.error) });
        }

        try {
            await authService.deleteAccount(req.userId, parsed.data.password);

            req.log.info({ userId: req.userId }, "user account deleted");
            return res.sendStatus(204);
        } catch (err) {
            if (err instanceof AuthError) {
                req.log.warn({ reason: "auth_rejected", status: err.status }, "account deletion rejected");
                return res.status(err.status).json(err.payload);
            }
            return next(err);
        }
    }
};
