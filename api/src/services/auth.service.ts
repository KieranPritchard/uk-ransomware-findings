import { user } from "../types/user.js";
import { User } from "../models/user.model.js";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { AuthToken } from "../models/AuthToken.model.js";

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

// Default repository wiring the service to Mongoose models
export const defaultAuthRepo = {
    userExists: (email: string) => User.exists({ email }),
    createUser: (data: { name: string; email: string; password: string }) => User.create(data),
    getUsers: () => User.find(),
    findUserByEmailWithPassword: (email: string) => User.findOne({ email }).select("+password"),
    updatePassword: async (email: string, passwordHash: string) =>
        User.updateOne({ email }, { $set: { password: passwordHash } }),
    findUserById: (id: string) => User.findById(id),
    createToken: async (userId: mongoose.Types.ObjectId, tokenHash: string, expiresAt: Date) => {
        // Creates the authtoken for the current user
        await AuthToken.create({
            user: userId,
            tokenHash,
            expiresAt,
        });
    },
    deleteTokenById: async (id: string) => {
        await AuthToken.deleteOne({ _id: id });
    },
};

export type AuthRepo = typeof defaultAuthRepo;

// Function to create a new token
async function createToken(
    user: { _id: mongoose.Types.ObjectId },
    repo: AuthRepo,
): Promise<string> {
    // Creates a hexadecimal string to define a token
    const token = randomBytes(32).toString("hex");

    // Creates the authtoken for the current user
    await repo.createToken(
        user._id,
        createHash("sha256").update(token).digest("hex"),
        new Date(Date.now() + tokenLifetimeMs),
    );

    // Returns the function
    return token;
}

// Creates the public use object
const publicUser = (user: Pick<user, "id" | "name" | "email">) => ({
    id: user.id,
    name: user.name,
    email: user.email,
});

export class AuthService {
    private readonly repo: AuthRepo;

    constructor(repo: AuthRepo = defaultAuthRepo) {
        this.repo = repo;
    }

    // Method to register the user
    async register(input: { name: string; email: string; password: string }) {
        // Checks if the user exists
        const existing = await this.repo.userExists(input.email);
        if (existing) {
            throw new AuthError(422, { errors: { email: ["That email is already registered"] } });
        }

        try {
            // Creates the new user
            const user = await this.repo.createUser({
                name: input.name,
                email: input.email,
                password: await bcrypt.hash(input.password, 12),
            });

            // Creates the token for the user
            const token = await createToken(user._id, this.repo);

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

    // Handles the forgotten password reset
    async forgotPassword(input: { email: string; password: string; confirmPassword: string }) {
        // Checks that the new password matches confirmation
        if (input.password !== input.confirmPassword) {
            throw new AuthError(422, {
                errors: { confirmPassword: ["Passwords do not match"] },
            });
        }

        // Checks if the user exists
        const existing = await this.repo.userExists(input.email);
        if (!existing) {
            throw new AuthError(404, { errors: { email: ["No account found with that email"] } });
        }

        try {
            // Hashes and updates the user's password
            const passwordHash = await bcrypt.hash(input.password, 12);
            const result = await this.repo.updatePassword(input.email, passwordHash);
            if (result.matchedCount === 0) {
                throw new AuthError(404, { errors: { email: ["No account found with that email"] } });
            }

            return { message: "Password updated successfully" };
        } catch (error) {
            // Handles the errors
            if (error instanceof AuthError) {
                throw error;
            }
            if (error instanceof mongoose.Error && error.name === "ValidationError") {
                throw new AuthError(422, { errors: { form: ["Password details are invalid"] } });
            }
            throw error;
        }
    }

    // Handles logging in
    async login(input: { email: string; password: string }) {
        // Finds the user and checks if their password is correct
        const user = await this.repo.findUserByEmailWithPassword(input.email);
        if (!user || !(await bcrypt.compare(input.password, user.password))) {
            throw new AuthError(422, {
                errors: { email: ["These credentials do not match our records."] },
            });
        }

        // Creates their token and sets their user to public
        const token = await createToken(user._id, this.repo);
        return { user: publicUser(user), token };
    }

    // Gets the user data
    async me(userId?: string) {
        // Checks if a user id was provided
        if (!userId) throw new AuthError(401, { message: "Unauthenticated" });

        try {
            // Gets the user and returns it
            const user = await this.repo.findUserById(userId);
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
        await this.repo.deleteTokenById(authTokenId);
    }
}

export const authService = new AuthService();
