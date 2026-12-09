import { Hono } from "hono";
import type { AppEnv } from "../lib/env";

export const healthRoute = new Hono<AppEnv>();

healthRoute.get("/health", (c) => {
  return c.json({
    success: true,
    data: {
      status: "healthy",
      timestamp: new Date().toISOString(),
      environment: c.env.ENVIRONMENT,
      version: "0.0.1",
    },
  });
});

healthRoute.get("/health/ready", async (c) => {
  try {
    // Check database connectivity
    const db = c.env.DB;
    await db.prepare("SELECT 1").first();
    
    return c.json({
      success: true,
      data: {
        status: "ready",
        timestamp: new Date().toISOString(),
        checks: {
          database: "connected",
        },
      },
    });
  } catch (err) {
    return c.json(
      {
        success: false,
        error: "Service not ready",
        data: {
          status: "not_ready",
          timestamp: new Date().toISOString(),
          checks: {
            database: "disconnected",
          },
        },
      },
      503
    );
  }
});