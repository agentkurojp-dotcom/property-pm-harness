import { HTTPException } from "hono/http-exception";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { AppEnv } from "../lib/env";

// JWT verification using Web Crypto (Cloudflare Workers compatible)
let jwksCache: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJWKS(env: AppEnv["Bindings"]) {
  if (!jwksCache) {
    const issuer = env.BETTER_AUTH_ISSUER || `https://${env.ENVIRONMENT}.example.com`;
    jwksCache = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
  }
  return jwksCache;
}

async function verifyJWT(token: string, env: AppEnv["Bindings"]): Promise<{ id: string; email: string; role: string } | null> {
  try {
    // In production: validate with JWKS from Better Auth
    const jwks = getJWKS(env);
    const { payload } = await jwtVerify(token, jwks);
    
    return {
      id: payload.sub as string,
      email: payload.email as string,
      role: (payload.role as string) || "tenant",
    };
  } catch (err) {
    // Development fallback: decode mock token (base64 JSON)
    if (env.ENVIRONMENT === "development") {
      try {
        const payload = JSON.parse(atob(token.split(".")[1] || ""));
        if (payload && payload.id) {
          return {
            id: payload.id,
            email: payload.email || "dev@example.com",
            role: payload.role || "admin",
          };
        }
      } catch {
        // Ignore decode errors
      }
    }
    return null;
  }
}

export function authMiddleware() {
  return async (c: any, next: any) => {
    const authHeader = c.req.header("Authorization");
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new HTTPException(401, { message: "Unauthorized: Missing or invalid token" });
    }

    const token = authHeader.slice(7);
    const user = await verifyJWT(token, c.env);
    
    if (!user) {
      throw new HTTPException(401, { message: "Unauthorized: Invalid or expired token" });
    }

    c.set("user", user);
    await next();
  };
}

export function optionalAuthMiddleware() {
  return async (c: any, next: any) => {
    const authHeader = c.req.header("Authorization");
    
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      const user = await verifyJWT(token, c.env);
      if (user) {
        c.set("user", user);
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

// New exports for CAP routes
export const requireAuth = authMiddleware;

export function requireOwnerOrAdmin() {
  return requireRole("owner", "admin");
}

export function requireVendorOrManagerOrAdmin() {
  return requireRole("vendor", "manager", "admin");
}

export function getCurrentUser(c: any) {
  return c.get("user");
}
