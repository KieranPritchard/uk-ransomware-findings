import { NextFunction, Request, Response } from "express";
import { registerSchema } from "../schema/register.schema.js";
import { formatZodErrors } from "../lib/formatZodErrors.js";
import { user } from "../types/user.js";
import { User } from "../models/User.js";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { AuthToken } from "../models/AuthToken.js";
import { loginSchema } from "../schema/login.schema.js";

// Stores the token lifetime
const tokenLifetimeMs = 7 * 24 * 60 * 60 * 1000;

// Function to create a new token
async function createToken(user: { _id: mongoose.Types.ObjectId }): Promise<string> {
    // Creates a hexadecimal string to define a token
    const token = randomBytes(32).toString("hex");

    // Creates the authtoken for the current user
    await AuthToken.create({
        user: user._id,
        tokenHash: createHash("sha256").update(token).digest("hex"),
        expiresAt: new Date(Date.now() + tokenLifetimeMs),
    });

    // Returns the function
    return token;
}

// Creates the public use object
const publicUser = (user: user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
});

class AuthService {
    // Method to register the user
    async register(request: Request, response: Response, next: NextFunction) {
        // Validates the request data
        const result = registerSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({ errors: formatZodErrors(result.error) });
        }

        // Stores the validated (and normalised) data
        const { name, email, password } = result.data;

        try {
            // Checks if the user exists
            const existingUser = await User.exists({ email });
            if (existingUser) {
                return response.status(422).json({ errors: { email: ["That email is already registered"] } });
            }
        
            // Creates a new user
            const user = await User.create({
                name,
                email,
                password: await bcrypt.hash(password, 12),
            });
        
            // Returns the response
            return response.status(201).json({ user: publicUser(user), token: await createToken(user) });
        } catch (error) {
            // Handles the error
            if (error instanceof mongoose.Error && error.name === "ValidationError") {
                return response.status(422).json({ errors: { form: ["Registration details are invalid"] } });
            }
            if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
                return response.status(422).json({ errors: { email: ["That email is already registered"] } });
            }
            return next(error);
        }
    }

    async login(request: Request, response: Response, next: NextFunction){
        // Validates the data
        const result = loginSchema.safeParse(request.body ?? {});
        if (!result.success) {
            return response.status(422).json({
                errors: { email: ["These credentials do not match our records."] },
            });
        }

        // Extracts the email and password from the request data
        const { email, password } = result.data;

        try {
            // Gets the user based on the email
            const user = await User.findOne({ email }).select("+password");

            // Checks if the credentials are correct
            if (!user || !(await bcrypt.compare(password, user.password))) {
                return response.status(422).json({
                    errors: { email: ["These credentials do not match our records."] },
                });
            }

            // Returns the response
            return response.json({ user: publicUser(user), token: await createToken(user) });
        } catch (error) {
            return next(error);
        }
    }

    // Handles getting the users data
    async me(request: Request, response: Response, next: NextFunction) {
        try {
            const user = await User.findById(request.userId);
            if (!user) return response.status(401).json({ message: "Unauthenticated" });
            return response.json(publicUser(user));
        } catch (error) {
            if (error instanceof mongoose.Error.CastError) {
                return response.status(401).json({ message: "Unauthenticated" });
            }
            return next(error);
        }
    }

    // Handles logging out
    async logout(request: Request, response: Response, next: NextFunction) {
        try {
            await AuthToken.deleteOne({ _id: request.authTokenId });
            return response.sendStatus(204);
        } catch (error) {
            return next(error);
        }
    }
}

export const authService = new AuthService()