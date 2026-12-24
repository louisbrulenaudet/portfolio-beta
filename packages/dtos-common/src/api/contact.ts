import { Subject } from "@repo/enums-common";
import * as z from "zod/mini";

export const CONTACT_MESSAGE_MAX_LENGTH = 5000;

export const SendEmailRequestSchema = z.object({
  subject: z.enum(Subject),
  email: z.email(),
  message: z.optional(
    z.string().check(z.maxLength(CONTACT_MESSAGE_MAX_LENGTH)),
  ),
  "cf-turnstile-response": z.string().check(z.minLength(1), z.maxLength(2048)),
});
export const SendEmailResponseSchema = z.object({
  success: z.boolean(),
  message: z.optional(z.string()),
  error: z.optional(z.string()),
  code: z.optional(z.string()),
});
export type SendEmailRequest = z.infer<typeof SendEmailRequestSchema>;
export type SendEmailResponse = z.infer<typeof SendEmailResponseSchema>;
