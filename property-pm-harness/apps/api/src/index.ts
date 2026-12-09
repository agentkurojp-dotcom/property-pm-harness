import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { prettyJSON } from "hono/pretty-json";
import type { AppEnv } from "./lib/env";
import { healthRoute } from "./routes/health";
import { flagsRoute } from "./routes/flags";
import { propertiesRoute } from "./routes/properties";
import { tenantsRoute } from "./routes/tenants";
import { vendorsRoute } from "./routes/vendors";
import { dispatchesRoute } from "./routes/dispatches";
import { slipsRoute } from "./routes/slips";
import { errorMiddleware, notFoundMiddleware } from "./middleware/error";
import { authMiddleware, optionalAuthMiddleware } from "./middleware/auth";

// Durable Object stubs for Agent Runtime and Workflows
export class AgentRuntime {
  state: any;
  env: any;
  constructor(state: any, env: any) {
    this.state = state;
    this.env = env;
  }
  async fetch(request: Request) {
    return new Response("Agent Runtime", { status: 200 });
  }
}

export class WorkflowRuntime {
  state: any;
  env: any;
  constructor(state: any, env: any) {
    this.state = state;
    this.env = env;
  }
  async fetch(request: Request) {
    return new Response("Workflow Runtime", { status: 200 });
  }
}

const app = new Hono<AppEnv>();

// Global middleware
app.use("*", logger());
app.use("*", prettyJSON());
app.use("*", cors({
  origin: ["http://localhost:5173", "http://localhost:3000", "https://*.pages.dev"],
  allowHeaders: ["Content-Type", "Authorization"],
  allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  exposeHeaders: ["Content-Length"],
  maxAge: 86400,
  credentials: true,
}));

// Health check (no auth)
app.route("/api", healthRoute);

// Protected routes
const api = new Hono<AppEnv>();
api.use("*", authMiddleware());

api.route("/flags", flagsRoute);
api.route("/properties", propertiesRoute);
api.route("/tenants", tenantsRoute);
api.route("/vendors", vendorsRoute);
api.route("/dispatches", dispatchesRoute);
api.route("/slips", slipsRoute);

app.route("/api", api);

// 404 handler
app.notFound(notFoundMiddleware());

// Error handler
app.onError(errorMiddleware());

export default app;
export type AppType = typeof app;