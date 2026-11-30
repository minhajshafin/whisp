import User from "../models/userModel.js";
import jwt from "jsonwebtoken";
import TokenBlacklist from "../models/tokenBlacklistModel.js";
import {
  generateVerificationToken,
  hashToken,
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../services/emailService.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

// Register user
export const register = async (req, res) => {
  try {
    const rawUsername = req.body?.username;
    const rawEmail = req.body?.email;
    const password = req.body?.password;

    const username = typeof rawUsername === "string" ? rawUsername.trim() : "";
    const email =
      typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

    if (username.length < 3 || username.length > 32) {
      return res
        .status(400)
        .json({ message: "Username must be 3-32 characters." });
    }
    if (!EMAIL_RE.test(email) || email.length > 128) {
      return res.status(400).json({ message: "Valid email is required." });
    }
    if (
      typeof password !== "string" ||
      password.length < 6 ||
      password.length > 64
    ) {
      return res
        .status(400)
        .json({ message: "Password must be 6-64 characters." });
    }

    const userExists = await User.findOne({
      $or: [
        { email },
        { username: { $regex: new RegExp(`^${escapeRegex(username)}$`, "i") } },
      ],
    });
    if (userExists) {
      return res
        .status(400)
        .json({ message: "Username or email already exists" });
    }

    // Generate verification token
    const verificationToken = generateVerificationToken();
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const user = await User.create({
      username,
      email,
      password,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
    });

    // Send verification email
    try {
      await sendVerificationEmail(email, username, verificationToken);
    } catch (emailError) {
      if (process.env.NODE_ENV !== "test") {
        console.error("Failed to send verification email:", emailError);
      }
      if (process.env.NODE_ENV === "development") {
        const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173")
          .trim()
          .replace(/\/+$/, "");
        console.info(
          `[DEV] Verification URL for ${email}: ${clientUrl}/verify-email/${verificationToken}`
        );
      }
    }

    res.status(201).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      message:
        "Registration successful! Please check your email to verify your account.",
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res
        .status(400)
        .json({ message: "Username or email already exists" });
    }
    console.error(error);
    res.status(500).json({ message: "Failed to register user" });
  }
};

// Login user
export const login = async (req, res) => {
  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password = req.body?.password;

    if (!EMAIL_RE.test(email) || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ message: "Valid email and password are required." });
    }

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      return res.status(403).json({
        message:
          "Please verify your email before logging in. Check your inbox for the verification link.",
        requiresVerification: true,
      });
    }

    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      bio: user.bio || "",
      avatar: user.avatar || "",
      isEmailVerified: user.isEmailVerified,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to login" });
  }
};

// Logout user
export const logout = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(400).json({ message: "No token provided" });
    }

    const decoded = jwt.decode(token);
    const expiresAt = decoded?.exp
      ? new Date(decoded.exp * 1000)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    try {
      await TokenBlacklist.create({ token, expiresAt });
    } catch (blErr) {
      if (blErr?.code !== 11000) throw blErr;
    }

    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to logout" });
  }
};

// Verify email
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        message:
          "Invalid or expired verification token. Please request a new verification email.",
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.json({
      message: "Email verified successfully! You can now log in.",
      verified: true,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to verify email" });
  }
};

// Resend verification email
export const resendVerification = async (req, res) => {
  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Valid email is required." });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: "Email is already verified" });
    }

    const verificationToken = generateVerificationToken();
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = verificationExpires;
    await user.save();

    try {
      await sendVerificationEmail(user.email, user.username, verificationToken);
      res.json({
        message:
          "Verification email resent successfully. Please check your inbox.",
      });
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
      if (process.env.NODE_ENV === "development") {
        const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173")
          .trim()
          .replace(/\/+$/, "");
        console.info(
          `[DEV] Verification URL for ${user.email}: ${clientUrl}/verify-email/${verificationToken}`
        );
      }
      res.status(500).json({
        message: "Failed to send verification email. Please try again later.",
      });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to resend verification email" });
  }
};

// Request password reset
export const forgotPassword = async (req, res) => {
  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Valid email is required." });
    }

    const genericResponse = {
      message:
        "If an account with that email exists, a password reset link has been sent.",
    };

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const rawToken = generateVerificationToken();
    user.passwordResetToken = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    try {
      await sendPasswordResetEmail(user.email, user.username, rawToken);
    } catch (emailError) {
      console.error("Failed to send password reset email:", emailError);
      if (process.env.NODE_ENV === "development") {
        const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173")
          .trim()
          .replace(/\/+$/, "");
        console.info(
          `[DEV] Password reset URL for ${user.email}: ${clientUrl}/reset-password/${rawToken}`
        );
      }
    }

    return res.status(200).json(genericResponse);
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Failed to process password reset request" });
  }
};

// Reset password using token
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body || {};

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 6 ||
      newPassword.length > 64
    ) {
      return res
        .status(400)
        .json({ message: "New password must be 6-64 characters." });
    }

    const hashed = hashToken(token);
    const user = await User.findOne({
      passwordResetToken: hashed,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired password reset token.",
      });
    }

    user.password = newPassword; // pre-save hook hashes & updates passwordChangedAt
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    return res.status(200).json({
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to reset password" });
  }
};
