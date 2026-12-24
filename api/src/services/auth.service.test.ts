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
};

type FakeAuthRepo = AuthRepo & { deletedTokenIds: string[] };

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
        }],
    ]);
    const deletedTokenIds: string[] = [];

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
        getUsers: () => Array.from(users.values()) as never,
        findUserByEmailWithPassword: (email) =>
            (Array.from(users.values()).find((user) => user.email === email) ?? null) as never,
        updatePassword: async (email, passwordHash) => {
            const existingEntry = [...users.entries()].find(([, user]) => user.email === email);
            if (!existingEntry) {
                return { matchedCount: 0, modifiedCount: 0 } as never;
            }
            const [id, user] = existingEntry;
            users.set(id, { ...user, password: passwordHash });
            return { matchedCount: 1, modifiedCount: 1 } as never;
        },
        findUserById: (id) => {
            if (id === "invalid-id") {
                throw new mongoose.Error.CastError("ObjectId", id, "_id");
            }
            return (users.get(id) ?? null) as never;
        },
        createToken: async () => {},
        deleteTokenById: async (id) => {
            deletedTokenIds.push(id);
        },
        deletedTokenIds,
    };
}

// Runs the tests
describe("AuthService", () => {
    it("rejects registration without required input", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.rejects(
            () => service.register({ name: "", email: "", password: "" }),
            (err) => err instanceof AuthError && err.status === 422,
        );
    });

    it("registers a user with required input", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.doesNotReject(() =>
            service.register({ name: "test_2", email: "test2@example.com", password: "Password123!" }),
        );
    });

    it("rejects forgotPassword when passwords do not match", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.rejects(
            () =>
                service.forgotPassword({
                    email: "test1@example.com",
                    password: "NewPassword123!",
                    confirmPassword: "DifferentPassword123!",
                }),
            (err) => err instanceof AuthError && err.status === 422,
        );
    });

    it("rejects forgotPassword for an unknown email", async () => {
        const service = new AuthService(makeFakeAuthRepo());
        await assert.rejects(
            () =>
                service.forgotPassword({
                    email: "missing@example.com",
                    password: "NewPassword123!",
                    confirmPassword: "NewPassword123!",
                }),
            (err) => err instanceof AuthError && err.status === 404,
        );
    });

    it("updates the password on forgotPassword and lets the user log in with it", async () => {
        const repo = makeFakeAuthRepo();
        const service = new AuthService(repo);

        const res = await service.forgotPassword({
            email: "test1@example.com",
            password: "NewPassword123!",
            confirmPassword: "NewPassword123!",
        });
        assert.deepEqual(res, { message: "Password updated successfully" });

        await assert.doesNotReject(() =>
            service.login({ email: "test1@example.com", password: "NewPassword123!" }),
        );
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
});
