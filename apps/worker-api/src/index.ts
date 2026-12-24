import type { Context } from "hono";
import { AppEnvironment } from "@repo/enums-common";
import {
  apiSecureHeaders,
  errorHandler,
  jsonMethodNotAllowed,
  notFoundHandler,
  requestIdMiddleware,
  sentryMiddleware,
} from "@repo/hono-middleware";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { prettyJSON } from "hono/pretty-json";
import { timeout } from "hono/timeout";
import { timing } from "hono/timing";
import type { AppEnv } from "./app-env";
import { version } from "../package.json";
import { corsMiddleware } from "./middlewares/cors";
import { csrfMiddleware } from "./middlewares/csrf";
import emailRoute from "./routes/email";
import healthRoute from "./routes/health";

const API_TIMEOUT_MS = 15_000;
const MAX_BODY_BYTES = 3 * 1024 * 1024;

const app = new Hono<AppEnv>();

app.use(requestIdMiddleware);
app.use(sentryMiddleware(app, { release: `worker-api@${version}` }));
app.use(jsonMethodNotAllowed(app));
app.use(apiSecureHeaders);
app.use("/api/*", corsMiddleware);
app.use("/api/*", csrfMiddleware);

const api = new Hono<AppEnv>();

api.use(
  timing({
    enabled: (c: Context<AppEnv>) => c.env.ENVIRONMENT === AppEnvironment.DEV,
  }),
);

api.use(async function gatewayDeadline(c, next) {
  const controller = new AbortController();
  c.set("deadlineSignal", controller.signal);
  const enforce = timeout(API_TIMEOUT_MS, () => {
    const error = new HTTPException(504, { message: "Gateway Timeout" });
    controller.abort(error);
    return error;
  });
  return await enforce(c, next);
});

api.use(
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: () => {
      throw new HTTPException(413, { message: "Request body too large" });
    },
  }),
);

const pretty = prettyJSON();
api.use(async function devPrettyJson(c, next) {
  if (c.env.ENVIRONMENT === AppEnvironment.DEV) {
    return pretty(c, next);
  }
  return await next();
});

api.route("/email", emailRoute);
api.route("/health", healthRoute);

app.route("/api/v1", api);

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default app;
