import { env, exports } from "cloudflare:workers";
import { expect, it, vi } from "vitest";
import app from "../../src/index";

function submit(
  token = "token",
  message = "<b>hello</b>",
  signal?: AbortSignal,
) {
  return app.request(
    "/api/v1/email/send",
    {
      method: "POST",
      signal: signal ?? null,
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:5174",
      },
      body: JSON.stringify({
        subject: "general",
        email: "sender@example.com",
        message,
        "cf-turnstile-response": token,
      }),
    },
    env,
  );
}

it("does not start delivery after a client disconnects during verification", async () => {
  const client = new AbortController();
  const fetch = vi.fn<typeof globalThis.fetch>().mockImplementationOnce(() => {
    client.abort();
    return Promise.resolve(
      Response.json({ success: true, hostname: "localhost" }),
    );
  });
  vi.stubGlobal("fetch", fetch);
  const response = await submit("token", "hello", client.signal);
  expect(fetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  expect(fetch).toHaveBeenCalledOnce();
  expect(response.status).toBe(502);
});

it("rejects a contact request above the gateway body limit before delivery", async () => {
  const response = await exports.default.fetch(
    new Request("http://example.com/api/v1/email/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:5174",
      },
      body: "{}".padStart(3 * 1024 * 1024 + 1),
    }),
  );
  expect(response.status).toBe(413);
  expect(await response.json()).toEqual({
    error: "Request body too large",
    requestId: response.headers.get("X-Request-Id"),
  });
});

it("rejects a missing token before calling either provider", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal("fetch", fetch);
  const response = await submit("");
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    error: "Bad Request",
    requestId: response.headers.get("X-Request-Id"),
    issues: [{ path: "cf-turnstile-response" }],
  });
  expect(fetch).not.toHaveBeenCalled();
});

it.each([4999, 5000])("accepts a message of %i characters", async (length) => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(
      Response.json({ success: true, hostname: "localhost" }),
    )
    .mockResolvedValueOnce(Response.json({ id: "sent" }));
  vi.stubGlobal("fetch", fetch);
  const response = await submit("token", "é".repeat(length));
  expect(response.status).toBe(200);
});

it("rejects oversized messages before verifying the challenge", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal("fetch", fetch);
  const response = await submit("token", "é".repeat(5001));
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    issues: [{ path: "message" }],
  });
  expect(fetch).not.toHaveBeenCalled();
});

it.each([{ success: false }, { success: true, hostname: "other.example.com" }])(
  "never delivers an invalid challenge %o",
  async (result) => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(Response.json(result));
    vi.stubGlobal("fetch", fetch);
    const response = await submit();
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      success: false,
      code: "API_TURNSTILE_VERIFICATION_FAILED",
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);

it("escapes the message and sends it only to the configured mailbox", async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(
      Response.json({ success: true, hostname: "localhost" }),
    )
    .mockResolvedValueOnce(Response.json({ id: "sent" }));
  vi.stubGlobal("fetch", fetch);
  const response = await submit();
  expect(response.status).toBe(200);
  expect(fetch).toHaveBeenNthCalledWith(
    1,
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    expect.objectContaining({ method: "POST" }),
  );
  const body = fetch.mock.calls[1]?.[1]?.body;
  if (typeof body !== "string") {
    throw new TypeError("Expected a JSON body");
  }
  expect(JSON.parse(body)).toMatchObject({
    to: [env.CONTACT_EMAIL_RECIPIENT],
    reply_to: "sender@example.com",
    html: expect.stringContaining("&lt;b&gt;hello"),
  });
});

it("keeps upstream details private on delivery failure", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(
        Response.json({ success: true, hostname: "localhost" }),
      )
      .mockResolvedValueOnce(new Response("private", { status: 403 })),
  );
  const response = await submit();
  expect(response.status).toBe(502);
  expect(await response.text()).not.toContain("private");
});
