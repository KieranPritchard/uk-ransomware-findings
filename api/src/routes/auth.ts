import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../middleware/requireAuth.js";
import { authController } from "../controllers/auth.controller.js";

// Creates a new router
const router = Router();

// Sets the rate limit window
const windowMs = 15 * 60 * 1000;

// Limits password reset requests per ip address
const ipLimit = rateLimit({ windowMs, limit: 10 });

// Limits reset emails per email address
const emailLimit = rateLimit({
    windowMs,
    limit: 3,
    keyGenerator: (req) => String(req.body?.email).trim().toLowerCase(),
});

// Limits failed login attempts per ip address
const loginLimit = rateLimit({ windowMs, limit: 10, skipSuccessfulRequests: true });

// Handles the register requests
router.post("/register", authController.register);

// Handles the login request
router.post("/login", loginLimit, authController.login);

// Handles requesting a password reset link
router.post("/forgot-password", ipLimit, emailLimit, authController.forgotPassword);

// Handles setting the new password
router.post("/reset-password", ipLimit, authController.resetPassword);

// Route to handle getting the user data
router.get("/me", requireAuth, authController.me);

// Route to handle log outs
router.post("/logout", requireAuth, authController.logout);

export default router;