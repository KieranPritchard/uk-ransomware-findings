import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import { requireAuth } from "../middleware/requireAuth.js";
import { AuthToken } from "../models/AuthToken.js";
import { User, type IUser } from "../models/User.js";
import { user } from "../types/user.js";

// Creates a new router
const router = Router();

// Stores the pattern for the email
const emailPattern = /^\S+@\S+\.\S+$/;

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
  // Stores the data from the request
  const { name, email, password } = (request.body ?? {}) as Partial<Record<keyof IUser, unknown>>;
  
  // Stores the errors
  const errors: Record<string, string[]> = {};

  // Validates the request data
  if (typeof name !== "string" || !name.trim()) errors.name = ["Name is required"];
  if (typeof email !== "string" || !emailPattern.test(email)) {
    errors.email = ["A valid email is required"];
  }
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.password = ["Password must be between 8 and 72 bytes"];
  }
  if (Object.keys(errors).length) return response.status(422).json({ errors });

  try {
    // Checks if the data changed
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      throw new Error("Validated registration fields became invalid");
    }

    // Normalises the email and checks if the user exists
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.exists({ email: normalizedEmail });
    if (existingUser) {
      return response.status(422).json({ errors: { email: ["That email is already registered"] } });
    }

    // Creates a new user
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
    });

    // Returns the response
    return response.status(201).json({ user: publicUser(user), token: await createToken(user) });
  } catch (error) {
    // Handls the error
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
  // Stores the data from the request
  const { email, password } = request.body ?? {};

  // Validates the data
  if (typeof email !== "string" || !emailPattern.test(email) || typeof password !== "string") {
    return response.status(422).json({
      errors: { email: ["These credentials do not match our records."] },
    });
  }

  try {
    // Gets the user based on the email
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
    
    // Checks if the credentails are correct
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
