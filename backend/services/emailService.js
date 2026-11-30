import nodemailer from "nodemailer";
import crypto from "crypto";

const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getClientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:5173")
    .trim()
    .replace(/\/+$/, "");

const getEmailAuth = () => {
  const user = (process.env.EMAIL_USER || "").trim();
  const pass = (process.env.EMAIL_PASS || "").replace(/\s+/g, "");
  return { user, pass };
};

const getFromAddress = () => {
  const explicitFrom = (process.env.EMAIL_FROM || "").trim();
  if (explicitFrom) return explicitFrom;
  const user = (process.env.EMAIL_USER || "").trim();
  return user ? `"Whisp" <${user}>` : "";
};

const postJson = async (url, headers, body, providerName) => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `${providerName} email failed (${res.status}): ${detail || res.statusText}`
    );
  }
};

const deliverEmail = async ({ to, subject, html }) => {
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  if (resendKey) {
    const from = getFromAddress() || "Whisp <onboarding@resend.dev>";
    await postJson(
      "https://api.resend.com/emails",
      { Authorization: `Bearer ${resendKey}` },
      { from, to: [to], subject, html },
      "Resend"
    );
    return;
  }

  const brevoKey = (process.env.BREVO_API_KEY || "").trim();
  if (brevoKey) {
    const senderEmail = (process.env.EMAIL_FROM || process.env.EMAIL_USER || "").trim();
    if (!senderEmail) {
      throw new Error("EMAIL_FROM or EMAIL_USER is required for Brevo");
    }
    await postJson(
      "https://api.brevo.com/v3/smtp/email",
      { "api-key": brevoKey },
      {
        sender: { name: "Whisp", email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      },
      "Brevo"
    );
    return;
  }

  const webhookUrl = (process.env.EMAIL_WEBHOOK_URL || "").trim();
  if (webhookUrl) {
    const secret = (process.env.EMAIL_WEBHOOK_SECRET || "").trim();
    await postJson(
      webhookUrl,
      {},
      { to, subject, html, ...(secret ? { secret } : {}) },
      "Webhook"
    );
    return;
  }

  const { user, pass } = getEmailAuth();
  if (!user || !pass) {
    throw new Error("Email credentials are not configured");
  }
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transporter.sendMail({
    from: `"Whisp" <${user}>`,
    to,
    subject,
    html,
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
    await deliverEmail({ to, subject, html });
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
  const clientUrl = getClientUrl();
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
  const clientUrl = getClientUrl();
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
