import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../lib/env";

export function authMiddleware() {
  return async (c: any, next: any) => {
    const authHeader = c.req.header("Authorization");
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new HTTPException(401, { message: "Unauthorized: Missing or invalid token" });
    }

    const token = authHeader.slice(7);
    
    // TODO: Validate token with Better Auth or JWT verification
    // For now, decode mock token for development
    try {
      // In production, validate with Better Auth
      // const session = await validateSession(token, c.env.SESSION_KV);
      
      // Mock user for development
      c.set("user", {
        id: "dev-user-1",
        email: "dev@example.com",
        role: "admin",
      });
    } catch (err) {
      throw new HTTPException(401, { message: "Unauthorized: Invalid token" });
    }

    await next();
  };
}

export function optionalAuthMiddleware() {
  return async (c: any, next: any) => {
    const authHeader = c.req.header("Authorization");
    
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      try {
        // Mock user for development
        c.set("user", {
          id: "dev-user-1",
          email: "dev@example.com",
          role: "admin",
        });
      } catch (err) {
        // Ignore invalid tokens for optional auth
      }
    }

    await next();
  };
}

export function requireRole(...roles: string[]) {
  return async (c: any, next: any) => {
    const user = c.get("user");
    
    if (!user) {
      throw new HTTPException(401, { message: "Unauthorized" });
    }

    if (!roles.includes(user.role)) {
      throw new HTTPException(403, { message: "Forbidden: Insufficient permissions" });
    }

    await next();
  };
}