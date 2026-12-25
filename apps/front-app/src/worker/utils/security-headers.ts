import { config } from "../../config";

const apiOrigin = new URL(import.meta.env.PUBLIC_API_URL ?? config.apiOrigin)
  .origin;

const BASELINE_SECURITY_HEADERS = {
  "X-XSS-Protection": "0",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Permitted-Cross-Domain-Policies": "none",
  "Origin-Agent-Cluster": "?1",
} as const;

const HTML_ONLY_SECURITY_HEADERS = {
  "X-DNS-Prefetch-Control": "on",
  "Permissions-Policy": [
    "accelerometer=()",
    "autoplay=()",
    "camera=()",
    "cross-origin-isolated=()",
    "display-capture=()",
    "encrypted-media=()",
    "fullscreen=(self)",
    "geolocation=()",
    "gyroscope=()",
    "magnetometer=()",
    "microphone=()",
    "midi=()",
    "payment=()",
    "picture-in-picture=()",
    "publickey-credentials-get=()",
    "screen-wake-lock=()",
    "usb=()",
    "xr-spatial-tracking=()",
  ].join(", "),
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://louisbrulenaudet.com https://challenges.cloudflare.com",
    "font-src 'self'",
    `connect-src 'self' https://challenges.cloudflare.com ${apiOrigin} https://cloudflareinsights.com https://static.cloudflareinsights.com`,
    "frame-src https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self' ${apiOrigin} https://challenges.cloudflare.com`,
    "frame-ancestors 'none'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; "),
} as const;

const LINK_PRECONNECT_CONTACT = [
  `<${apiOrigin}>; rel=preconnect; crossorigin`,
  "<https://challenges.cloudflare.com>; rel=preconnect; crossorigin",
].join(", ");

const BLOCKED_HEADERS = [
  "Public-Key-Pins",
  "X-Powered-By",
  "X-AspNet-Version",
] as const;

export function applySecurityHeaders(headers: Headers, pathname: string): void {
  const contentType = headers.get("Content-Type");

  for (const [name, value] of Object.entries(BASELINE_SECURITY_HEADERS)) {
    headers.set(name, value);
  }

  BLOCKED_HEADERS.forEach((name) => {
    headers.delete(name);
  });

  if (contentType && !contentType.includes("text/html")) {
    if (contentType.includes("text/markdown")) {
      headers.set("X-Robots-Tag", "noindex");
    }
    return;
  }

  for (const [name, value] of Object.entries(HTML_ONLY_SECURITY_HEADERS)) {
    headers.set(name, value);
  }

  if (pathname === "/contact") {
    headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    headers.set("Link", LINK_PRECONNECT_CONTACT);
  } else {
    headers.set("Cross-Origin-Opener-Policy", "same-origin");
    headers.set("Cross-Origin-Resource-Policy", "same-origin");
    headers.set("Document-Policy", "js-profiling");
  }
}
