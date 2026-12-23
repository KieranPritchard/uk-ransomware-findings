import { afterEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import type { NextFunction, Request, Response } from "express";
import { groupController } from "./group.controller.js";
import { groupService } from "../services/group.service.js";

function makeRes() {
    const out: { statusCode: number; body: unknown } = { statusCode: 200, body: undefined };
    const res = {
        status(code: number) {
            out.statusCode = code;
            return this;
        },
        json(data: unknown) {
            out.body = data;
            return this;
        },
    } as unknown as Response;
    return { res, out };
}

afterEach(() => mock.restoreAll());

describe("groupController guards", () => {
    it("returns 400 for invalid ObjectId without calling service", async () => {
        const spy = mock.method(groupService, "getById", async () => {
            throw new Error("should not run");
        });

        const req = { params: { id: "not-an-id" } } as unknown as Request;
        const { res, out } = makeRes();
        const next: NextFunction = (err) => {
            throw err;
        };

        await groupController.getById(req, res, next);
        assert.equal(spy.mock.callCount(), 0);
        assert.equal(out.statusCode, 400);
    });

    it("returns 422 for invalid body without calling service", async () => {
        const spy = mock.method(groupService, "create", async () => {
            throw new Error("should not run");
        });

        const req = { body: {} } as Request;
        const { res, out } = makeRes();
        const next: NextFunction = (err) => {
            throw err;
        };

        await groupController.create(req, res, next);
        assert.equal(spy.mock.callCount(), 0);
        assert.equal(out.statusCode, 422);
    });
});
