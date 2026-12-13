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
import tenantInquiriesRoute from "./routes/tenant_inquiries";
import equipmentFlagsRoute from "./routes/equipment_flags";
import immediateTicketsRoute from "./routes/immediate_tickets";
import ownerApprovalsRoute from "./routes/owner_approvals";
import { errorMiddleware, notFoundMiddleware } from "./middleware/error";
import { authMiddleware, optionalAuthMiddleware } from "./middleware/auth";

// Re-export Durable Objects from do/index
export { AgentRuntime, WorkflowRuntime } from "./do";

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

// Original routes
api.route("/flags", flagsRoute);
api.route("/properties", propertiesRoute);
api.route("/tenants", tenantsRoute);
api.route("/vendors", vendorsRoute);
api.route("/dispatches", dispatchesRoute);
api.route("/slips", slipsRoute);

// CAP-001..CAP-008 routes
api.route("/tenant-inquiries", tenantInquiriesRoute);      // CAP-001
api.route("/equipment-flags", equipmentFlagsRoute);        // CAP-002
api.route("/immediate-tickets", immediateTicketsRoute);    // CAP-004
api.route("/owner-approvals", ownerApprovalsRoute);        // CAP-006

app.route("/api", api);

// 404 handler
app.notFound(notFoundMiddleware());

// Error handler
app.onError(errorMiddleware());

export default app;
export type AppType = typeof app;