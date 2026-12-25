import app from "../src/index";

export const env = {
  ENVIRONMENT: "dev",
  CORS_ORIGINS: "http://localhost:5174",
  CLOUDFLARE_TURNSTILE_SECRET_KEY: "test-secret",
  RESEND_API_KEY: "test-api-key",
  CONTACT_EMAIL_FROM: "from@example.com",
  CONTACT_EMAIL_RECIPIENT: "to@example.com",
  SENTRY_DSN: "",
  CF_VERSION_METADATA: {
    id: "sandbox",
    tag: "",
    timestamp: "2026-01-01T00:00:00Z",
  },
} satisfies Env;

export const exports = {
  default: {
    fetch: (request: Request) => app.request(request, undefined, env),
  },
};
