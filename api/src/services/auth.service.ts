// services/auth.service.ts
import { user } from "../types/user.js";
import { User } from "../models/user.model.js";
import { AuthToken } from "../models/AuthToken.model.js";
import { PasswordReset } from "../models/PasswordReset.model.js";
import { sendMail } from "../lib/mail.js";
import { isBreached } from "../lib/breached.js";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { registerSchema } from "../schema/register.schema.js";
import { EmailVerification } from "../models/EmailVerification.model.js";
import { frontendUrl } from "../lib/config.js";
import { EmailChange } from "../models/EmailChange.model.js";

// Stores the token lifetime
const tokenLifetimeMs = 7 * 24 * 60 * 60 * 1000;

// Stores the reset link lifetime
const resetLifetimeMs = 30 * 60 * 1000;

// Stores the verification link lifetime
const verificationLifetimeMs = 24 * 60 * 60 * 1000;

// Stores how long an unverified account is kept
const unverifiedLifetimeMs = 7 * 24 * 60 * 60 * 1000;

// Hashes a token before it is stored or looked up
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export class AuthError extends Error {
    constructor(
        public readonly status: number,
        public readonly payload: Record<string, unknown>,
    ) {
        super(typeof payload.message === "string" ? payload.message : "Auth error");
    }
}

// Builds a validation error for a single field
const fieldError = (field: string, message: string) =>
    new AuthError(422, { errors: { [field]: [message] } });

// Checks for MongoDB's duplicate key error
const isDuplicateKey = (error: unknown) =>
    typeof error === "object" && error !== null && "code" in error && error.code === 11000;

// Default repository wiring the service to Mongoose models
export const defaultAuthRepo = {
    userExists: (email: string) => User.exists({ email }),
    createUser: (data: { name: string; email: string; password: string }) =>
        User.create({ ...data, unverifiedExpiresAt: new Date(Date.now() + unverifiedLifetimeMs) }),
    getUsers: () => User.find(),
    findUserByEmail: (email: string) => User.findOne({ email }),
    saveVerificationToken: async (userId: mongoose.Types.ObjectId, tokenHash: string, expiresAt: Date) => {
        await EmailVerification.updateOne({ user: userId }, { tokenHash, expiresAt }, { upsert: true });
    },
    consumeVerificationToken: (tokenHash: string) =>
        EmailVerification.findOneAndDelete({ tokenHash, expiresAt: { $gt: new Date() } }),
    markEmailVerified: (id: mongoose.Types.ObjectId) =>
        User.findByIdAndUpdate(id, {
            $set: { emailVerifiedAt: new Date() },
            $unset: { unverifiedExpiresAt: 1 },
        }),
    findUserByEmailWithPassword: (email: string) => User.findOne({ email }).select("+password"),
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
    saveResetToken: async (userId: mongoose.Types.ObjectId, tokenHash: string, expiresAt: Date) => {
        // Replaces any older reset token for this user
        await PasswordReset.updateOne({ user: userId }, { tokenHash, expiresAt }, { upsert: true });
    },
    consumeResetToken: (tokenHash: string, session?: mongoose.ClientSession) =>
        PasswordReset.findOneAndDelete(
            { tokenHash, expiresAt: { $gt: new Date() } },
            { session },
        ),
    updatePasswordById: (id: mongoose.Types.ObjectId, password: string, session?: mongoose.ClientSession) =>
        User.findByIdAndUpdate(
            id,
            { $set: { password, emailVerifiedAt: new Date() }, $unset: { unverifiedExpiresAt: 1 } },
            { session },
        ),
    deleteUserTokens: async (userId: mongoose.Types.ObjectId, session?: mongoose.ClientSession) => {
        await AuthToken.deleteMany({ user: userId }, { session });
    },
    findUserByIdWithPassword: (id: string) => User.findById(id).select("+password"),
    deleteResetTokensByUserId: async (
        userId: mongoose.Types.ObjectId,
        session?: mongoose.ClientSession,
    ) => {
        await PasswordReset.deleteMany({ user: userId }, { session });
    },
    deleteUserById: async (
        id: mongoose.Types.ObjectId,
        session?: mongoose.ClientSession,
    ) => {
        await User.findByIdAndDelete(id, { session });
    },
    sendMail,
    isBreached,
    updateNameById: (id: string, name: string) =>
        User.findByIdAndUpdate(id, { $set: { name } }, { new: true }),
    saveEmailChange: async (userId: mongoose.Types.ObjectId, newEmail: string, tokenHash: string, expiresAt: Date) => {
        // Replaces any older pending change for this user
        await EmailChange.updateOne({ user: userId }, { newEmail, tokenHash, expiresAt }, { upsert: true });
    },
    consumeEmailChange: (tokenHash: string) =>
        EmailChange.findOneAndDelete({ tokenHash, expiresAt: { $gt: new Date() } }),
    updateEmailById: (id: mongoose.Types.ObjectId, email: string) =>
        User.findByIdAndUpdate(id, { $set: { email } }),
    deleteEmailChangesByUserId: async (userId: mongoose.Types.ObjectId, session?: mongoose.ClientSession) => {
        await EmailChange.deleteMany({ user: userId }, { session });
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
        sha256(token),
        new Date(Date.now() + tokenLifetimeMs),
    );

    // Returns the function
    return token;
}

const toIso = (value: Date | string | undefined): string | undefined => {
    if (!value) return undefined;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

// Creates the public user object. Password hashes are never included.
const publicUser = (record: Pick<user, "id" | "name" | "email" | "createdAt" | "updatedAt">) => {
    const createdAt = toIso(record.createdAt);
    const updatedAt = toIso(record.updatedAt);
    return {
        id: record.id,
        name: record.name,
        email: record.email,
        ...(createdAt ? { createdAt } : {}),
        ...(updatedAt ? { updatedAt } : {}),
    };
};

export class AuthService {
    private readonly repo: AuthRepo;

    constructor(repo: AuthRepo = defaultAuthRepo) {
        this.repo = repo;
    }

    // Private helper method to validate passwords
    private async validatePassword(password: string) {
        if (password.length < 12 || Buffer.byteLength(password) > 72) {
            throw fieldError("password", "Use at least 12 characters and no more than 72 bytes");
        }
        if (await this.repo.isBreached(password)) {
            throw fieldError("password", "That password has appeared in a breach");
        }
    }

    // Sends verification email
    private async sendVerification(userId: mongoose.Types.ObjectId, email: string) {
        const token = randomBytes(32).toString("hex");
        await this.repo.saveVerificationToken(userId, sha256(token), new Date(Date.now() + verificationLifetimeMs));
        await this.repo.sendMail(email, "Verify your email",
            `Verify your email:\n${frontendUrl()}/verify-email#token=${token}\n\n` +
            "This link expires in 24 hours. Unverified accounts are deleted after 7 days.");
    }

    // Verifies the email
    async verifyEmail(token: string) {
        const record = await this.repo.consumeVerificationToken(sha256(token));
        if (!record) throw fieldError("form", "This link is invalid or expired");
        await this.repo.markEmailVerified(record.user);
    }

    // Runs verification
    async resendVerification(email: string) {
        const user = await this.repo.findUserByEmail(email.trim().toLowerCase());
        if (!user || user.emailVerifiedAt) return;
        await this.sendVerification(user._id, user.email);
    }

    // Method to register the user
    async register(input: { name: string; email: string; password: string; confirmPassword: string }) {
        // Parses the data
        const parsed = registerSchema.safeParse(input);
        if (!parsed.success) {
            throw fieldError("form", "Registration details are invalid");
        }
        const { name, email, password, confirmPassword } = parsed.data;

        // Checks if the passwords do not match
        if (password !== confirmPassword) {
            throw fieldError("confirmPassword", "Passwords do not match");
        }

        // Validates the password
        await this.validatePassword(password);

        // Checks if the user exists
        if (await this.repo.userExists(email)) {
            throw fieldError("email", "That email is already registered");
        }

        try {
            // Creates the new user
            const user = await this.repo.createUser({
                name,
                email,
                password: await bcrypt.hash(password, 12),
            });

            // Sends an email for verification
            void this.sendVerification(user._id, user.email).catch(console.error);

            // Returns the user
            return { user: publicUser(user) };
        } catch (error) {
            // Handles the errors
            if (error instanceof mongoose.Error && error.name === "ValidationError") {
                throw fieldError("form", "Registration details are invalid");
            }
            if (isDuplicateKey(error)) {
                throw fieldError("email", "That email is already registered");
            }
            throw error;
        }
    }

    // Handles the forgotten password request
    async requestPasswordReset(email: string) {
        const address = email.trim().toLowerCase();

        // Checks if the user exists, without revealing the answer
        const user = await this.repo.userExists(address);
        if (!user) return;

        // Creates the reset token and stores its hash
        const token = randomBytes(32).toString("hex");
        await this.repo.saveResetToken(user._id, sha256(token), new Date(Date.now() + resetLifetimeMs));

        // Emails the reset link
        await this.repo.sendMail(address, "Reset your password",
            `Reset your password:\n${frontendUrl()}/reset-password#token=${token}\n\n` +
            "This link expires in 30 minutes. If you didn't ask for it, ignore this email.");
    }

    // Handles the forgotten password reset
    async resetPassword(input: { token: string; password: string; confirmPassword: string }) {
        const invalidLink = () => fieldError("form", "This link is invalid or expired");

        // Checks that the new password matches confirmation
        if (input.password !== input.confirmPassword) {
            throw fieldError("confirmPassword", "Passwords do not match");
        }

        // Validates the password
        await this.validatePassword(input.password);
        const passwordHash = await bcrypt.hash(input.password, 12);

        const session = await mongoose.startSession();
        let email = "";
        try {
            await session.withTransaction(async () => {
                const record = await this.repo.consumeResetToken(sha256(input.token), session);
                if (!record) throw invalidLink();

                const user = await this.repo.updatePasswordById(record.user, passwordHash, session);
                if (!user) throw invalidLink();

                // Signs out every session and cancels pending email changes
                await this.repo.deleteUserTokens(record.user, session);
                await this.repo.deleteEmailChangesByUserId(record.user, session);
                email = user.email;
            });
        } finally {
            await session.endSession();
        }

        // Sends the confirmation only after the changes are committed
        void this.repo.sendMail(email, "Your password changed",
            "If this wasn't you, contact support.").catch(console.error);
        return { message: "Password updated successfully" };
    }

    // Handles logging in
    async login(input: { email: string; password: string }) {
        // Finds the user and checks if their password is correct
        const user = await this.repo.findUserByEmailWithPassword(input.email);
        if (!user || !(await bcrypt.compare(input.password, user.password))) {
            throw fieldError("email", "These credentials do not match our records.");
        }

        if (!user.emailVerifiedAt) {
            throw new AuthError(403, { message: "Verify your email before logging in" });
        }

        // Creates their token and sets their user to public
        const token = await createToken(user._id, this.repo);
        return { user: publicUser(user), token };
    }

    // Changes the user's name
    async updateName(userId: string, name: string) {
        const user = await this.repo.updateNameById(userId, name);
        if (!user) throw new AuthError(401, { message: "Unauthenticated" });
        return publicUser(user);
    }

    // Emails a confirmation link to the new address
    async requestEmailChange(userId: string, email: string, password: string) {
        const user = await this.repo.findUserByIdWithPassword(userId);
        if (!user || !(await bcrypt.compare(password, user.password))) {
            throw fieldError("password", "Password is incorrect.");
        }

        // Stays quiet if taken, so accounts aren't revealed
        if (await this.repo.userExists(email)) return;

        const token = randomBytes(32).toString("hex");
        await this.repo.saveEmailChange(user._id, email, sha256(token), new Date(Date.now() + resetLifetimeMs));

        void this.repo.sendMail(email, "Confirm your new email",
            `Confirm your new email:\n${frontendUrl()}/confirm-email#token=${token}\n\n` +
            "This link expires in 30 minutes.").catch(console.error);
        void this.repo.sendMail(user.email, "Email change requested",
            "If this wasn't you, reset your password.").catch(console.error);
    }

    // Switches to the new email once the link is used
    async confirmEmailChange(token: string) {
        const invalidLink = () => fieldError("form", "This link is invalid or expired");

        const record = await this.repo.consumeEmailChange(sha256(token));
        if (!record) throw invalidLink();

        try {
            await this.repo.updateEmailById(record.user, record.newEmail);
        } catch (error) {
            // Someone else registered the address in the meantime
            if (isDuplicateKey(error)) throw invalidLink();
            throw error;
        }

        // Reset links sent to the old address must stop working
        await this.repo.deleteResetTokensByUserId(record.user);
    }

    // Portable copy of the account data we hold (UK GDPR Arts. 15 and 20)
    async exportAccount(userId?: string) {
        const account = await this.me(userId);
        return {
            exportedAt: new Date().toISOString(),
            account,
        };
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

    // Deletes the account
    async deleteAccount(userId: string | undefined, password: string) {
        if (!userId) throw new AuthError(401, { message: "Unauthenticated" });

        let user;
        try {
            user = await this.repo.findUserByIdWithPassword(userId);
        } catch (error) {
            if (error instanceof mongoose.Error.CastError) {
                throw new AuthError(401, { message: "Unauthenticated" });
            }
            throw error;
        }

        if (!user || !(await bcrypt.compare(password, user.password))) {
            throw fieldError("password", "Password is incorrect.");
        }

        const objectId = user._id as mongoose.Types.ObjectId;
        const email = user.email;

        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                // 1. Revoke active sessions and pending reset tokens and email changes
                await this.repo.deleteUserTokens(objectId, session);
                await this.repo.deleteResetTokensByUserId(objectId, session);
                await this.repo.deleteEmailChangesByUserId(objectId, session);

                // 2. Clean up or anonymise domain records (invoices, audit logs, uploads)
                //    before removing the user record.

                // 3. Delete the user document
                await this.repo.deleteUserById(objectId, session);
            });
        } finally {
            await session.endSession();
        }

        // 4. Send erasure confirmation outside the DB transaction
        void this.repo
            .sendMail(
                email,
                "Your account has been deleted",
                "Your account and associated session tokens have been permanently removed.",
            )
            .catch(console.error);
    }
}

export const authService = new AuthService();