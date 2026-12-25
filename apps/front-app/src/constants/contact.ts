import { config } from "../config";
const api =
  import.meta.env.PUBLIC_API_URL ??
  (import.meta.env.DEV ? "http://localhost:8700" : config.apiOrigin);
export const CONTACT_FORM_ENDPOINT = new URL("/api/v1/email/send", api).href;
export const TURNSTILE_SITE_KEY =
  import.meta.env.PUBLIC_TURNSTILE_SITE_KEY ??
  (import.meta.env.DEV ? "1x00000000000000000000AA" : undefined);
