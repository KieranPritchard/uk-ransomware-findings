import { describe, it } from "node:test";
import { AuthToken } from "../models/AuthToken.js";
import mongoose from "mongoose";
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

// Builds the fake operations for using the repository
function makeFakeAuthRepo(): AuthRepo {
    // Builds up the basic users
    const users = new Map<string, FakeUser>([
        ["user_1", {
            _id: "user_1",
            id: "user_1",
            name: "test_user_1",
            email: "test1@example.com",
            password: "Password123!",
        }],
    ]);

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
        findUserByEmailWithPassword: (email) =>
            (Array.from(users.values()).find((user) => user.email === email) ?? null) as never,
        findUserById: (id) => (users.get(id) ?? null) as never,
        createToken: async (userId, tokenHash, expiresAt) => {
            await AuthToken.create({
                user: userId,
                tokenHash,
                expiresAt,
            });
        },
        deleteTokenById: async (id) => {
            await AuthToken.deleteOne({ _id: id });
        },
    };
}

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
        const created = await service.register({name: "test_2", email: "test2@example.com", password: "Password123!"})
    })

});