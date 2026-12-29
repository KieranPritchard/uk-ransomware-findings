// services/auth.service.test.ts
import { describe, it } from "node:test";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import assert from "node:assert/strict";
import { AuthError, AuthService, type AuthRepo } from "./auth.service.js";

// Defines a fake user
type FakeUser = {
    _id: string;
    id: string;
    name: string;
    email: string;
    password: string;
    emailVerifiedAt?: Date;
};

type FakeAuthRepo = AuthRepo & { deletedTokenIds: string[]; emails: string[] };

// Builds the fake operations for using the repository
function makeFakeAuthRepo(): FakeAuthRepo {
    // Builds up the basic users
    const users = new Map<string, FakeUser>([
        ["user_1", {
            _id: "user_1",
            id: "user_1",
            name: "test_user_1",
            email: "test1@example.com",
            password: bcrypt.hashSync("Password123!", 12),
            emailVerifiedAt: new Date(),
        }],
    ]);
    const deletedTokenIds: string[] = [];
    const resets = new Map<string, string>(); // tokenHash -> userId
    const emails: string[] = [];
    const verifications = new Map<string, string>(); // tokenHash -> userId

    // Returns the different actions that can be used
    return {
        userExists: (email) =>
            ([...users.values()].find((user) => user.email === email) ?? null) as never,
        createUser: async (data) => {
            if (!data.name || !data.email || !data.password) {
                throw new mongoose.Error.ValidationError();
            }
            const id = `user_${users.size + 1}`;
            const user = { _id: id, id, ...data };
            users.set(id, user);
            return user as never;
        },
        findUserByEmail: (email) =>
            (Array.from(users.values()).find((user) => user.email === email) ?? null) as never,
        saveVerificationToken: async (userId, tokenHash) => {
            verifications.set(tokenHash, String(userId));
        },
        consumeVerificationToken: (tokenHash) => {
            const user = verifications.get(tokenHash);
            verifications.delete(tokenHash);
            return (user ? { user } : null) as never;
        },
        markEmailVerified: (id) => {
            const user = users.get(String(id));
            if (user) user.emailVerifiedAt = new Date();
            return (user ?? null) as never;
        },
        getUsers: () => Array.from(users.values()) as never,
        findUserByEmailWithPassword: (email) =>
            (Array.from(users.values()).find((user) => user.email === email) ?? null) as never,
        findUserById: (id) => {
            if (id === "invalid-id") {
                throw new mongoose.Error.CastError("ObjectId", id, "_id");
            }
            return (users.get(id) ?? null) as never;
        },
        findUserByIdWithPassword: (id) => {
            if (id === "invalid-id") {
                throw new mongoose.Error.CastError("ObjectId", id, "_id");
            }
            return (users.get(id) ?? null) as never;
        },
        deleteResetTokensByUserId: async () => {},
        deleteUserById: async (id) => {
            users.delete(String(id));
        },
        createToken: async () => {},
        deleteTokenById: async (id) => {
            deletedTokenIds.push(id);
        },
        saveResetToken: async (userId, tokenHash) => {
            resets.set(tokenHash, String(userId));
        },
        consumeResetToken: (tokenHash) => {
            const user = resets.get(tokenHash);
            resets.delete(tokenHash);
            return (user ? { user } : null) as never;
        },
        updatePasswordById: (id, password) => {
            const user = users.get(String(id));
            if (user) user.password = password;
            return (user ?? null) as never;
        },
        deleteUserTokens: async () => {},
        sendMail: async (_to, _subject, text) => {
            emails.push(text);
        },
        isBreached: async () => false,
        deletedTokenIds,
        emails,
        updateNameById: (id, name) => {
            const user = users.get(id);
            if (user) user.name = name;
            return (user ?? null) as never;
        },
        saveEmailChange: async () => {},
        consumeEmailChange: () => null as never,
        updateEmailById: () => null as never,
        deleteEmailChangesByUserId: async () => {},
    };
}

// Runs the tests
describe("AuthService", () => {
    it("rejects registration without required input", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.rejects(
            () => service.register({ name: "", email: "", password: "", confirmPassword: "" }),
            (err) => err instanceof AuthError && err.status === 422,
        );
    });

    it("registers a user with required input", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.doesNotReject(() =>
            service.register({ name: "test_2", email: "test2@example.com", password: "Password123!@", confirmPassword: "Password123!@" }),
        );
    });

    it("sends nothing for an unknown email", async () => {
        const repo = makeFakeAuthRepo();
        await new AuthService(repo).requestPasswordReset("missing@example.com");
        assert.equal(repo.emails.length, 0);
    });

    it("rejects resetPassword when passwords do not match", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.rejects(
            () =>
                service.resetPassword({
                    token: "x",
                    password: "NewPassword123!",
                    confirmPassword: "DifferentPassword123!",
                }),
            (err) => err instanceof AuthError && err.status === 422,
        );
    });

    it("resets the password once using the emailed token", async (t) => {
        // Runs the transaction callback directly, with no database
        t.mock.method(mongoose, "startSession", async () => ({
            withTransaction: async (callback: () => Promise<unknown>) => callback(),
            endSession: async () => {},
        }) as unknown as mongoose.ClientSession);

        const repo = makeFakeAuthRepo();
        const service = new AuthService(repo);
        await service.requestPasswordReset("test1@example.com");

        // Pulls the token out of the email and checks it exists
        const token = repo.emails[0]?.match(/#token=([a-f0-9]+)/)?.[1];
        assert.ok(token, "Expected a reset token in the email");
        const input = { token, password: "NewPassword123!", confirmPassword: "NewPassword123!" };

        await service.resetPassword(input);
        await assert.doesNotReject(() =>
            service.login({ email: "test1@example.com", password: input.password }),
        );
        await assert.rejects(() => service.resetPassword(input), AuthError);
    });

    it("rejects logging in a user without required input", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.rejects(
            () =>
                service.login({
                    email: "",
                    password: "",
                }),
            (err) => err instanceof AuthError && err.status === 422,
        );
    });

    it("logs in a user with required input", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.doesNotReject(() =>
            service.login({ email: "test1@example.com", password: "Password123!" }),
        );
    });

    it("exports the public account without a password", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        const data = await service.exportAccount("user_1");

        assert.equal(typeof data.exportedAt, "string");
        assert.deepEqual(data.account, {
            id: "user_1",
            name: "test_user_1",
            email: "test1@example.com",
        });
        assert.equal("password" in data.account, false);
    });

    it("returns public user details from me", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        assert.deepEqual(await service.me("user_1"), {
            id: "user_1",
            name: "test_user_1",
            email: "test1@example.com",
        });
    });

    it("rejects me without a user id or with an unknown user", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        const isUnauthenticated = (error: unknown) =>
            error instanceof AuthError && error.status === 401;

        await assert.rejects(() => service.me(), isUnauthenticated);
        await assert.rejects(() => service.me("unknown-user"), isUnauthenticated);
        await assert.rejects(() => service.me("invalid-id"), isUnauthenticated);
    });

    it("deletes the supplied token on logout and does nothing without an id", async () => {
        const repo = makeFakeAuthRepo();
        const service = new AuthService(repo);

        await service.logout("token_1");
        assert.deepEqual(repo.deletedTokenIds, ["token_1"]);

        await service.logout();
        assert.deepEqual(repo.deletedTokenIds, ["token_1"]);
    });

    it("blocks login until the email is verified, and uses the link once", async () => {
        const repo = makeFakeAuthRepo();
        const service = new AuthService(repo);
        const credentials = { email: "test2@example.com", password: "Password123!@" };

        await service.register({ name: "test_2", ...credentials, confirmPassword: credentials.password });
        // Lets the background email send finish
        await new Promise((resolve) => setImmediate(resolve));

        await assert.rejects(
            () => service.login(credentials),
            (error: unknown) => error instanceof AuthError && error.status === 403,
        );

        const token = repo.emails[0]?.match(/#token=([a-f0-9]+)/)?.[1];
        assert.ok(token, "Expected a verification token in the email");

        await service.verifyEmail(token);
        await assert.doesNotReject(() => service.login(credentials));
        await assert.rejects(() => service.verifyEmail(token), AuthError);
    });

    it("does not resend verification to unknown or verified emails", async () => {
        const repo = makeFakeAuthRepo();
        const service = new AuthService(repo);

        await service.resendVerification("missing@example.com");
        await service.resendVerification("test1@example.com");

        assert.equal(repo.emails.length, 0);
    });
});