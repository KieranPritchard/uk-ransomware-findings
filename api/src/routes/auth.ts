import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { authController } from "../controllers/auth.controller.js";

// Creates a new router
const router = Router();

// Handles the register requests
router.post("/register", authController.register);

// Handles the login request
router.post("/login", authController.login);

// Route to handle getting the user data
router.get("/me", requireAuth, authController.me);

// Route to handle log outs
router.post("/logout", requireAuth, authController.logout);

export default router;