import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.js";
import Otp from "../models/otp.js";
import sendEmail from "../utils/sendEmail.js";

const OTP_TTL_SECONDS = 2 * 60; // Strict 2-minute OTP lifetime
const OTP_TTL_MS = OTP_TTL_SECONDS * 1000;

const normalizeEmail = (email = "") => email.trim().toLowerCase();

const verifyOtpRecord = async (email, rawOtp, { consume = false } = {}) => {
  const code = String(rawOtp || "").trim();
  if (!code) {
    return { ok: false, expired: false, message: "Verification code is required" };
  }

  const record = await Otp.findOne({ email });
  if (!record) {
    return {
      ok: false,
      expired: true,
      message: "Verification code has expired. Please resend a new code or try again from the start.",
    };
  }

  if (record.expiresAt <= new Date()) {
    await Otp.deleteOne({ _id: record._id });
    return {
      ok: false,
      expired: true,
      message: "Verification code expired after 2 minutes. Please resend a new code or try again from the start.",
    };
  }

  if (record.code !== code) {
    return { ok: false, expired: false, message: "Invalid verification code" };
  }

  if (consume) {
    await Otp.deleteOne({ _id: record._id });
  }
  return { ok: true };
};

const sessionResponse = (user) => ({
  token: jwt.sign(
    { id: user._id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  ),
  user: { id: user._id, name: user.name, email: user.email, role: user.role },
});

// POST /api/auth/check-email  → check if email is already registered
export const checkEmail = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!email) return res.status(400).json({ message: "Email is required" });

    const exists = await User.exists({ email });
    res.json({ exists: Boolean(exists) });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/send-otp  → send OTP ONLY for first-time sign-up
export const sendOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }

    if (await User.exists({ email })) {
      return res.status(400).json({
        message: "This email is already registered. Please switch to Login.",
      });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    await Otp.findOneAndUpdate(
      { email },
      { code, expiresAt: new Date(Date.now() + OTP_TTL_MS) },
      { upsert: true }
    );

    const emailResult = await sendEmail({
      to: email,
      subject: "ElectroMart - Verify Your Email",
      text: `Your ElectroMart verification code is: ${code}. It will expire in 2 minutes.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;padding:24px;border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;">
        <h2 style="margin:0 0 8px;color:#041E42;">Electro<span style="color:#FF9F0A;">Mart</span> Verification Code</h2>
        <p style="color:#475569;font-size:14px;margin:0 0 12px;">Use this verification code to complete your sign up:</p>
        <div style="font-size:32px;font-weight:800;letter-spacing:6px;color:#041E42;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:14px 18px;text-align:center;margin:16px 0;">${code}</div>
        <p style="color:#64748b;font-size:12px;margin:0;">This code expires in 2 minutes. If you didn’t request this, ignore this email.</p>
      </div>`,
    });

    if (!emailResult.delivered) {
      return res.status(502).json({
        message: emailResult.reason || "Failed to send verification email. Please try again.",
      });
    }

    res.json({
      message: "Verification code sent to your email",
      expiresInSeconds: OTP_TTL_SECONDS,
    });
  } catch (error) {
    console.error("sendOtp error:", error);
    res.status(500).json({ message: "Failed to send verification code" });
  }
};

// POST /api/auth/verify-otp
export const verifyOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const check = await verifyOtpRecord(email, req.body.otp);
    if (!check.ok) {
      return res.status(400).json({ message: check.message, expired: check.expired });
    }

    res.json({ valid: true });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/register  → verify OTP + save name and password
export const register = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { otp, password } = req.body;
    const name = (req.body.name || "").trim();

    if (!name) return res.status(400).json({ message: "Name is required" });
    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    if (await User.exists({ email })) {
      return res.status(400).json({ message: "This email is already registered" });
    }

    const check = await verifyOtpRecord(email, otp);
    if (!check.ok) {
      return res.status(400).json({ message: check.message, expired: check.expired });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    await Otp.deleteOne({ email });

    res.status(201).json(sessionResponse(user));
  } catch {
    res.status(500).json({ message: "Failed to create account" });
  }
};

// POST /api/auth/login  → password login for existing email
export const login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json(sessionResponse(user));
  } catch (error) {
    console.error("login error:", error);
    res.status(500).json({ message: "Login failed" });
  }
};

// POST /api/auth/request-email-change  (requires auth)
export const requestEmailChange = async (req, res) => {
  try {
    const newEmail = normalizeEmail(req.body.newEmail);
    if (!newEmail || !/^\S+@\S+\.\S+$/.test(newEmail)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }
    if (newEmail === req.user.email) {
      return res.status(400).json({ message: "This is already your current email" });
    }
    if (await User.exists({ email: newEmail })) {
      return res.status(400).json({ message: "This email is already registered" });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    await Otp.findOneAndUpdate(
      { email: newEmail },
      { code, expiresAt: new Date(Date.now() + OTP_TTL_MS) },
      { upsert: true }
    );

    const emailResult = await sendEmail({
      to: newEmail,
      subject: "ElectroMart - Confirm New Email",
      text: `Your OTP is: ${code}. It will expire in 2 minutes.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;padding:24px;border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;">
        <h2 style="margin:0 0 8px;color:#041E42;">Electro<span style="color:#FF9F0A;">Mart</span> Email Verification</h2>
        <p style="color:#475569;font-size:14px;margin:0 0 12px;">Use this OTP to confirm your new email address:</p>
        <div style="font-size:32px;font-weight:800;letter-spacing:6px;color:#041E42;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:14px 18px;text-align:center;margin:16px 0;">${code}</div>
        <p style="color:#64748b;font-size:12px;margin:0;">This code expires in 2 minutes. Do not share it with anyone.</p>
      </div>`,
    });

    if (!emailResult.delivered) {
      return res.status(502).json({
        message: emailResult.reason || "Failed to send verification email",
      });
    }

    res.json({
      message: "OTP sent successfully",
      expiresInSeconds: OTP_TTL_SECONDS,
    });
  } catch (error) {
    console.error("requestEmailChange error:", error);
    res.status(500).json({ message: "Failed to send OTP" });
  }
};

// POST /api/auth/confirm-email-change  (requires auth)
export const confirmEmailChange = async (req, res) => {
  try {
    const newEmail = normalizeEmail(req.body.newEmail);
    const check = await verifyOtpRecord(newEmail, req.body.otp);
    if (!check.ok) {
      return res.status(400).json({ message: check.message, expired: check.expired });
    }
    if (await User.exists({ email: newEmail })) {
      return res.status(400).json({ message: "This email is already registered" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.email = newEmail;
    await user.save();
    await Otp.deleteOne({ email: newEmail });

    res.json(sessionResponse(user));
  } catch (error) {
    console.error("confirmEmailChange error:", error);
    res.status(500).json({ message: "Failed to update email" });
  }
};