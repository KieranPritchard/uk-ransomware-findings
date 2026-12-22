import { user } from "../types/user.js";
import { User } from "../models/User.js";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { AuthToken } from "../models/AuthToken.js";

// Stores the token lifetime
const tokenLifetimeMs = 7 * 24 * 60 * 60 * 1000;

export class AuthError extends Error {
  constructor(
    public readonly status: number,
    public readonly payload: Record<string, unknown>,
  ) {
    super(typeof payload.message === "string" ? payload.message : "Auth error");
  }
}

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
    async register(input: { name: string; email: string; password: string }) {
        // Checks if the user exists
        const existing = await User.exists({ email: input.email });
        if (existing) {
            throw new AuthError(422, { errors: { email: ["That email is already registered"] } });
        }

        try {
            // Creates the new user
            const user = await User.create({
                name: input.name,
                email: input.email,
                password: await bcrypt.hash(input.password, 12),
            });

            // Creates the token for the user
            const token = await createToken(user._id);

            // Returns the user and the token
            return { user: publicUser(user), token };
        } catch (error) {
            // Handles the errors
            if (error instanceof mongoose.Error && error.name === "ValidationError") {
                throw new AuthError(422, { errors: { form: ["Registration details are invalid"] } });
            }
            if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
                throw new AuthError(422, { errors: { email: ["That email is already registered"] } });
            }
            throw error;
        }
    }

    // Handles logging in
    async login(input: { email: string; password: string }) {
        // Finds the user and checks if their password is correct
        const user = await User.findOne({ email: input.email }).select("+password");
        if (!user || !(await bcrypt.compare(input.password, user.password))) {
            throw new AuthError(422, {
                errors: { email: ["These credentials do not match our records."] },
            });
        }

        // Creates their token and sets their user to public
        const token = await createToken(user._id);
        return { user: publicUser(user), token };
    }

    // Gets the user data
    async me(userId?: string) {
        // Checks if a user id was provided
        if (!userId) throw new AuthError(401, { message: "Unauthenticated" });
        
        try {
            // Gets the user and returns it
            const user = await User.findById(userId);
            if (!user) throw new AuthError(401, { message: "Unauthenticated" });
            return publicUser(user);
        } catch (error) {
            // Handles the errors
            if (error instanceof mongoose.Error.CastError) {
                throw new AuthError(401, { message: "Unauthenticated" });
            }
            throw error;
        }
    }

    // Logs out functions
    async logout(authTokenId?: string) {
        if (!authTokenId) return;
        await AuthToken.deleteOne({ _id: authTokenId });
    }
}

export const authService = new AuthService()