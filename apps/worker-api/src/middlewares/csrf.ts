import { isUnsafeHttpMethod, parseHttpMethod } from "@repo/enums-common";
import { defineMiddleware } from "hono/handler";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../app-env";

export const csrfMiddleware = defineMiddleware<AppEnv>(
  async function originGate(c, next) {
    const method = parseHttpMethod(c.req.method);
    if (method === undefined || !isUnsafeHttpMethod(method)) {
      return await next();
    }

    if (c.get("allowedOrigin") === undefined) {
      throw new HTTPException(403, { message: "Forbidden" });
    }

    return await next();
  },
);
