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

// Limits failed account-deletion attempts per authenticated user
const deleteAccountLimiter = rateLimit({
    windowMs,
    limit: 5,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => req.userId ?? req.ip ?? "anonymous",
});

// Limits sign-ups per ip address
const registerLimit = rateLimit({ windowMs, limit: 10 });

// Limits email changes per authenticated user
const changeEmailLimit = rateLimit({
    windowMs,
    limit: 5,
    keyGenerator: (req) => req.userId ?? req.ip ?? "anonymous",
});

// Limits verification attempts per ip address
const verifyLimit = rateLimit({ windowMs, limit: 10 });

// Limits resend requests per ip address
const resendIpLimit = rateLimit({ windowMs, limit: 10 });

// Limits verification emails per email address
const resendEmailLimit = rateLimit({
    windowMs,
    limit: 3,
    keyGenerator: (req) => String(req.body?.email).trim().toLowerCase(),
});

// Handles the register requests
router.post("/register", registerLimit, authController.register);

// Handles verifying the email and resending the verification link
router.post("/verify-email", verifyLimit, authController.verifyEmail);
router.post("/resend-verification", resendIpLimit, resendEmailLimit, authController.resendVerification);

// handles updating the users details
router.patch("/account", requireAuth, authController.updateName);
router.post("/account/email", requireAuth, changeEmailLimit, authController.changeEmail);
router.post("/confirm-email", verifyLimit, authController.confirmEmail);

// Handles the login request
router.post("/login", loginLimit, authController.login);

// Handles requesting a password reset link
router.post("/forgot-password", ipLimit, emailLimit, authController.forgotPassword);

// Handles setting the new password
router.post("/reset-password", ipLimit, authController.resetPassword);

// Route to handle getting the user data
router.get("/me", requireAuth, authController.me);

// Portable copy of the signed-in user's account data
router.get("/account/export", requireAuth, authController.exportAccount);

// Route to handle log outs
router.post("/logout", requireAuth, authController.logout);

// Route to permanently delete the authenticated user's account (UK GDPR Art. 17)
router.delete("/account", requireAuth, deleteAccountLimiter, authController.deleteAccount);

export default router;