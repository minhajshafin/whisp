import nodemailer from "nodemailer";
import crypto from "crypto";

const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getEmailAuth = () => {
  const user = (process.env.EMAIL_USER || "").trim();
  const pass = (process.env.EMAIL_PASS || "").replace(/\s+/g, "");
  return { user, pass };
};

const createTransporter = () => {
  const { user, pass } = getEmailAuth();
  if (!user || !pass) {
    throw new Error("Email credentials are not configured");
  }
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
};

export const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

export const hashToken = (token) => {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
};

const sendEmail = async ({ to, subject, html, failureMessage, logLabel }) => {
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Whisp" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`${logLabel} sent to ${to}`);
    return true;
  } catch (error) {
    if (process.env.NODE_ENV !== "test") {
      console.error(`Error sending ${logLabel}:`, error);
    }
    throw new Error(failureMessage);
  }
};

export const sendVerificationEmail = (email, username, token) => {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const verificationUrl = `${clientUrl}/verify-email/${token}`;
  const safeUsername = escapeHtml(username);

  return sendEmail({
    to: email,
    subject: "Verify Your Email - Whisp",
    logLabel: "Verification email",
    failureMessage: "Failed to send verification email",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Welcome to Whisp, ${safeUsername}! 🕊️</h2>
        <p>Thanks for joining our cozy microblogging community.</p>
        <p>Please verify your email address by clicking the button below:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verificationUrl}"
             style="background-color: #4F46E5; color: white; padding: 12px 30px;
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            Verify Email
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">
          Or copy and paste this link into your browser:<br>
          <a href="${verificationUrl}">${verificationUrl}</a>
        </p>
        <p style="color: #666; font-size: 14px;">
          This link will expire in 24 hours.
        </p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">
          If you didn't create an account with Whisp, please ignore this email.
        </p>
      </div>
    `,
  });
};

export const sendPasswordResetEmail = (email, username, token) => {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const resetUrl = `${clientUrl}/reset-password/${token}`;
  const safeUsername = escapeHtml(username);

  return sendEmail({
    to: email,
    subject: "Password Reset Request - Whisp",
    logLabel: "Password reset email",
    failureMessage: "Failed to send password reset email",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p>Hi ${safeUsername},</p>
        <p>We received a request to reset your password. Click the button below to reset it:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}"
             style="background-color: #4F46E5; color: white; padding: 12px 30px;
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">
          Or copy and paste this link into your browser:<br>
          <a href="${resetUrl}">${resetUrl}</a>
        </p>
        <p style="color: #666; font-size: 14px;">
          This link will expire in 1 hour.
        </p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">
          If you didn't request a password reset, please ignore this email.
        </p>
      </div>
    `,
  });
};
