import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth } from "../middleware/requireAuth.js";
import { AuthToken } from "../models/AuthToken.js";
import { User } from "../models/User.js";
import { user } from "../types/user.js";
import { registerSchema } from "../schema/register.schema.js";
import { loginSchema } from "../schema/login.schema.js";

// Creates a new router
const router = Router();

// Converts a zod error into the { field: [messages] } shape the frontend expects
function formatErrors(error: z.ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    (errors[field] ??= []).push(issue.message);
  }

  return errors;
}

// Creates the public use object
const publicUser = (user: user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
});

// Stores the token lifetime
const tokenLifetimeMs = 7 * 24 * 60 * 60 * 1000;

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

// Handles the register requests
router.post("/register", async (request: Request, response: Response, next: NextFunction) => {
  // Validates the request data
  const result = registerSchema.safeParse(request.body ?? {});
  if (!result.success) {
    return response.status(422).json({ errors: formatErrors(result.error) });
  }

  // Stores the validated (and normalised) data
  const { name, email, password } = result.data;

  try {
    // Checks if the user exists
    const existingUser = await User.exists({ email });
    if (existingUser) {
      return response.status(422).json({ errors: { email: ["That email is already registered"] } });
    }

    // Creates a new user
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
    });

    // Returns the response
    return response.status(201).json({ user: publicUser(user), token: await createToken(user) });
  } catch (error) {
    // Handles the error
    if (error instanceof mongoose.Error && error.name === "ValidationError") {
      return response.status(422).json({ errors: { form: ["Registration details are invalid"] } });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return response.status(422).json({ errors: { email: ["That email is already registered"] } });
    }
    return next(error);
  }
});

// Handles the login request
router.post("/login", async (request, response, next) => {
  // Validates the data
  const result = loginSchema.safeParse(request.body ?? {});
  if (!result.success) {
    return response.status(422).json({
      errors: { email: ["These credentials do not match our records."] },
    });
  }

  const { email, password } = result.data;

  try {
    // Gets the user based on the email
    const user = await User.findOne({ email }).select("+password");

    // Checks if the credentials are correct
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return response.status(422).json({
        errors: { email: ["These credentials do not match our records."] },
      });
    }

    // Returns the response
    return response.json({ user: publicUser(user), token: await createToken(user) });
  } catch (error) {
    return next(error);
  }
});

// Route to handle getting the user data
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

// Route to handle log outs
router.post("/logout", requireAuth, async (request, response, next) => {
  try {
    await AuthToken.deleteOne({ _id: request.authTokenId });
    return response.sendStatus(204);
  } catch (error) {
    return next(error);
  }
});

export default router;