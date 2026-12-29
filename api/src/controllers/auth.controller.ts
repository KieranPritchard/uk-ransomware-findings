import type { NextFunction, Request, Response } from "express";
import { registerSchema } from "../schema/register.schema.js";
import { loginSchema } from "../schema/login.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { AuthError, authService } from "../services/auth.service.js";
import { forgotPasswordSchema, resetPasswordSchema } from "../schema/passwordReset.schema.js";
import { deleteAccountSchema } from "../schema/deleteAccount.schema.js";
import { SESSION_COOKIE, cookieOptions } from "../lib/sessionCookie.js";
import z from "zod";
import { changeEmailSchema, updateNameSchema } from "../schema/updateDetails.schema.js";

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

    // Handles verifying the email address
    async verifyEmail(req: Request, res: Response, next: NextFunction) {
        const parsed = z.object({ token: z.string().min(1) }).safeParse(req.body ?? {});
        if (!parsed.success) return res.status(422).json({ message: "Invalid link" });

        try {
            await authService.verifyEmail(parsed.data.token);
            return res.json({ message: "Email verified" });
        } catch (err) {
            if (err instanceof AuthError) return res.status(err.status).json(err.payload);
            return next(err);
        }
    },

    // Handles resending the verification link
    resendVerification(req: Request, res: Response) {
        const parsed = z.object({ email: z.string().trim().pipe(z.email()) }).safeParse(req.body ?? {});
        if (!parsed.success) return res.status(422).json({ message: "A valid email is required" });

        // Sends the same reply before looking up the account
        res.json({ message: "If that account needs verifying, we've sent a link" });

        void authService.resendVerification(parsed.data.email).catch((err) => {
            req.log.error({ err }, 'verification resend failed');
        });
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
            const { user, token } = await authService.login(parsed.data);
            res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
            
            req.log.info({ userId: user.id }, 'user logged in');
            return res.json({ user });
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

    // Handles changing the user's name
    async updateName(req: Request, res: Response, next: NextFunction) {
        const parsed = updateNameSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(422).json({ errors: formatZodErrors(parsed.error) });
        }

        try {
            const profile = await authService.updateName(req.userId!, parsed.data.name);

            req.log.info({ userId: req.userId }, "user name updated");
            return res.json(profile);
        } catch (err) {
            if (err instanceof AuthError) return res.status(err.status).json(err.payload);
            return next(err);
        }
    },

    // Handles requesting an email change
    async changeEmail(req: Request, res: Response, next: NextFunction) {
        const parsed = changeEmailSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(422).json({ errors: formatZodErrors(parsed.error) });
        }

        try {
            await authService.requestEmailChange(req.userId!, parsed.data.email, parsed.data.password);

            req.log.info({ userId: req.userId }, "email change requested");
            return res.json({ message: "If that address is available, we've sent a confirmation link." });
        } catch (err) {
            if (err instanceof AuthError) {
                req.log.warn({ status: err.status }, "email change rejected");
                return res.status(err.status).json(err.payload);
            }
            return next(err);
        }
    },

    // Handles confirming the new email address
    async confirmEmail(req: Request, res: Response, next: NextFunction) {
        const parsed = z.object({ token: z.string().min(1) }).safeParse(req.body ?? {});
        if (!parsed.success) return res.status(422).json({ message: "Invalid link" });

        try {
            await authService.confirmEmailChange(parsed.data.token);

            req.log.info("email change confirmed");
            return res.json({ message: "Email updated" });
        } catch (err) {
            if (err instanceof AuthError) return res.status(err.status).json(err.payload);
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
            res.clearCookie(SESSION_COOKIE, cookieOptions);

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
            res.clearCookie(SESSION_COOKIE, cookieOptions);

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
            res.clearCookie(SESSION_COOKIE, cookieOptions);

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