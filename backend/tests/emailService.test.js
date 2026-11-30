import { describe, it, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import { sendVerificationEmail } from "../services/emailService.js";

const ENV_KEYS = [
  "RESEND_API_KEY",
  "BREVO_API_KEY",
  "EMAIL_WEBHOOK_URL",
  "EMAIL_WEBHOOK_SECRET",
  "EMAIL_FROM",
  "EMAIL_USER",
  "EMAIL_PASS",
  "CLIENT_URL",
];

const snapshotEnv = () =>
  Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));

const clearEmailEnv = () => {
  for (const k of ENV_KEYS) delete process.env[k];
};

const restoreEnv = (snap) => {
  for (const k of ENV_KEYS) {
    if (snap[k] === undefined) delete process.env[k];
    else process.env[k] = snap[k];
  }
};

describe("HTTPS email transports", () => {
  const initialEnv = snapshotEnv();

  afterEach(() => {
    mock.restoreAll();
    restoreEnv(initialEnv);
  });

  it("sends via Resend API and strips trailing slashes from CLIENT_URL", async () => {
    clearEmailEnv();
    process.env.RESEND_API_KEY = "re_test_123";
    process.env.EMAIL_FROM = "Whisp <noreply@whisp.test>";
    process.env.CLIENT_URL = "https://whisp.pages.dev///";

    let captured = null;
    mock.method(globalThis, "fetch", async (url, init) => {
      captured = { url, init, body: JSON.parse(init.body) };
      return new Response(JSON.stringify({ id: "ok" }), { status: 200 });
    });

    await sendVerificationEmail("user@example.com", "alice", "tok_abc");

    assert.equal(captured.url, "https://api.resend.com/emails");
    assert.equal(captured.init.headers.Authorization, "Bearer re_test_123");
    assert.deepEqual(captured.body.to, ["user@example.com"]);
    assert.ok(
      captured.body.html.includes("https://whisp.pages.dev/verify-email/tok_abc")
    );
  });

  it("sends via Brevo API when BREVO_API_KEY is configured", async () => {
    clearEmailEnv();
    process.env.BREVO_API_KEY = "xkeysib_test";
    process.env.EMAIL_USER = "sender@gmail.com";

    let captured = null;
    mock.method(globalThis, "fetch", async (url, init) => {
      captured = { url, init, body: JSON.parse(init.body) };
      return new Response(JSON.stringify({ messageId: "1" }), { status: 201 });
    });

    await sendVerificationEmail("friend@example.com", "bob", "tok_xyz");

    assert.equal(captured.url, "https://api.brevo.com/v3/smtp/email");
    assert.equal(captured.init.headers["api-key"], "xkeysib_test");
    assert.equal(captured.body.sender.email, "sender@gmail.com");
    assert.deepEqual(captured.body.to, [{ email: "friend@example.com" }]);
  });

  it("sends via EMAIL_WEBHOOK_URL with optional secret", async () => {
    clearEmailEnv();
    process.env.EMAIL_WEBHOOK_URL = "https://script.google.com/macros/s/abc/exec";
    process.env.EMAIL_WEBHOOK_SECRET = "shh";

    let captured = null;
    mock.method(globalThis, "fetch", async (url, init) => {
      captured = { url, body: JSON.parse(init.body) };
      return new Response("ok", { status: 200 });
    });

    await sendVerificationEmail("buddy@example.com", "rafi", "tok_123");

    assert.equal(captured.url, "https://script.google.com/macros/s/abc/exec");
    assert.equal(captured.body.to, "buddy@example.com");
    assert.equal(captured.body.secret, "shh");
  });
});
