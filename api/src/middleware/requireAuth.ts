import { createHash } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { AuthToken } from "../models/AuthToken.model.js";

export async function requireAuth(
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void | Response> {
  const authorization = request.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";

  if (!token) {
    return response.status(401).json({ message: "Unauthenticated" });
  }

  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const authToken = await AuthToken.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    }).select("_id user");

    if (!authToken) {
      return response.status(401).json({ message: "Unauthenticated" });
    }

    request.userId = authToken.user.toString();
    request.authTokenId = authToken.id;
    return next();
  } catch (error) {
    return next(error);
  }
}
