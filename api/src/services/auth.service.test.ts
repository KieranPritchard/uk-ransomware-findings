import { AuthToken } from "../models/AuthToken.js";
import type { AuthRepo } from "./auth.service.js";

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