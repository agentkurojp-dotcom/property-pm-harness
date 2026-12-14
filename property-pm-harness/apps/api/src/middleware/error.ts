import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../lib/env";

export function errorMiddleware() {
  return async (c: any, next: any) => {
    try {
      await next();
    } catch (err) {
      if (err instanceof HTTPException) {
        return c.json(
          {
            success: false,
            error: err.message,
            status: err.status,
          },
          err.status
        );
      }

      console.error("Unhandled error:", err);

      return c.json(
        {
          success: false,
          error: "Internal server error",
          status: 500,
        },
        500
      );
    }
  };
}

export function notFoundMiddleware() {
  return (c: any) => {
    return c.json(
      {
        success: false,
        error: "Not found",
        status: 404,
      },
      404
    );
  };
}