import express from "express";
import {
  checkEmail,
  sendOtp,
  verifyOtp,
  register,
  login,
  getGoogleConfig,
  googleAuth,
  requestEmailChange,
  confirmEmailChange,
} from "../controllers/authController.js";
import requireAuth from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/check-email", checkEmail);
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);
router.post("/register", register);
router.post("/login", login);
router.get("/google-config", getGoogleConfig);
router.post("/google", googleAuth);

// Login ke baad email badalne ke liye
router.post("/request-email-change", requireAuth, requestEmailChange);
router.post("/confirm-email-change", requireAuth, confirmEmailChange);

export default router;