import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import { requireAuth } from "../middleware/requireAuth.js";
import { AuthToken } from "../models/AuthToken.js";
import { User, type IUser } from "../models/User.js";

const router = Router();
const emailPattern = /^\S+@\S+\.\S+$/;
const publicUser = (user: { id: string; name: string; email: string }) => ({
  id: user.id,
  name: user.name,
  email: user.email,
});
const tokenLifetimeMs = 7 * 24 * 60 * 60 * 1000;

async function createToken(user: { _id: mongoose.Types.ObjectId }): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await AuthToken.create({
    user: user._id,
    tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt: new Date(Date.now() + tokenLifetimeMs),
  });
  return token;
}

router.post("/register", async (request: Request, response: Response, next: NextFunction) => {
  const { name, email, password } = (request.body ?? {}) as Partial<Record<keyof IUser, unknown>>;
  const errors: Record<string, string[]> = {};

  if (typeof name !== "string" || !name.trim()) errors.name = ["Name is required"];
  if (typeof email !== "string" || !emailPattern.test(email)) {
    errors.email = ["A valid email is required"];
  }
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.password = ["Password must be between 8 and 72 bytes"];
  }
  if (Object.keys(errors).length) return response.status(422).json({ errors });

  try {
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      throw new Error("Validated registration fields became invalid");
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.exists({ email: normalizedEmail });
    if (existingUser) {
      return response.status(422).json({ errors: { email: ["That email is already registered"] } });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
    });

    return response.status(201).json({ user: publicUser(user), token: await createToken(user) });
  } catch (error) {
    if (error instanceof mongoose.Error && error.name === "ValidationError") {
      return response.status(422).json({ errors: { form: ["Registration details are invalid"] } });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return response.status(422).json({ errors: { email: ["That email is already registered"] } });
    }
    return next(error);
  }
});

router.post("/login", async (request, response, next) => {
  const { email, password } = request.body ?? {};
  if (typeof email !== "string" || !emailPattern.test(email) || typeof password !== "string") {
    return response.status(422).json({
      errors: { email: ["These credentials do not match our records."] },
    });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return response.status(422).json({
        errors: { email: ["These credentials do not match our records."] },
      });
    }

    return response.json({ user: publicUser(user), token: await createToken(user) });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, async (request, response, next) => {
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
});

router.post("/logout", requireAuth, async (request, response, next) => {
  try {
    await AuthToken.deleteOne({ _id: request.authTokenId });
    return response.sendStatus(204);
  } catch (error) {
    return next(error);
  }
});

export default router;
