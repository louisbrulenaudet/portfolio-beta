import type { SendEmailResponse } from "@repo/dtos-common/api";
import { SendEmailRequestSchema } from "@repo/dtos-common/api";
import {
  AppEnvironment,
  getSubjectLabel,
  TURNSTILE_FAILED,
} from "@repo/enums-common";
import { validator } from "@repo/hono-middleware";
import { Hono } from "hono";
import { html } from "hono/html";
import * as z from "zod/mini";
import type { AppEnv } from "../app-env";

const email = new Hono<AppEnv>();
const challenge = z.object({
  success: z.boolean(),
  hostname: z.optional(z.string()),
});
const delivery = z.object({ id: z.string().check(z.minLength(1)) });

email.post("/send", validator("json", SendEmailRequestSchema), async (c) => {
  const {
    CLOUDFLARE_TURNSTILE_SECRET_KEY: secret,
    CONTACT_EMAIL_FROM: from,
    CONTACT_EMAIL_RECIPIENT: to,
    RESEND_API_KEY: key,
  } = c.env;
  c.header("Cache-Control", "no-store");
  if (!secret || !from || !to || !key) {
    return c.json({ success: false, error: "Service indisponible." }, 503);
  }
  const data = c.req.valid("json");
  // Cancel both upstream calls before the gateway's 15 second deadline.
  const deadline = c.get("deadlineSignal");
  const signal = AbortSignal.any([
    c.req.raw.signal,
    AbortSignal.timeout(14_000),
    ...(deadline ? [deadline] : []),
  ]);
  const failure = {
    success: false,
    error: "Envoi impossible. Veuillez réessayer.",
  };
  try {
    const verification = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret,
          response: data["cf-turnstile-response"],
        }),
        signal,
      },
    );
    if (!verification.ok) {
      return c.json(failure, 502);
    }
    const result = challenge.parse(await verification.json());
    const origin = c.get("allowedOrigin");
    // Cloudflare's test secret always reports example.com, including on localhost.
    const testHost =
      c.env.ENVIRONMENT === AppEnvironment.DEV &&
      result.hostname === "example.com";
    if (
      !result.success ||
      !origin ||
      (!testHost && result.hostname !== new URL(origin).hostname)
    ) {
      return c.json({ success: false, code: TURNSTILE_FAILED }, 400);
    }
    const message = await html`<h1>Nouveau message de contact</h1>
      <p><strong>Sujet:</strong> ${getSubjectLabel(data.subject)}</p>
      <p><strong>Email:</strong> ${data.email}</p>
      ${
        data.message
          ? html`<strong>Message:</strong>
              <p>${data.message}</p>`
          : ""
      }`;
    signal.throwIfAborted();
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: data.email,
        subject: `Nouveau message de contact - ${data.subject}`,
        html: String(message),
      }),
      signal,
    });
    if (!response.ok) {
      return c.json(failure, 502);
    }
    delivery.parse(await response.json());
  } catch {
    return c.json(failure, 502);
  }
  const payload: SendEmailResponse = {
    success: true,
    message: "Email sent successfully",
  };
  return c.json(payload, 200);
});

export default email;
