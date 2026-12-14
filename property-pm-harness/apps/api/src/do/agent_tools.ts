import type { AppEnv } from "../lib/env";

/**
 * Agent tool definitions and execution
 */
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, any>;
  execute: (args: Record<string, any>, env: AppEnv["Bindings"]) => Promise<any>;
}

// Tool definitions for the AI agent
export const AGENT_TOOLS: ToolDefinition[] = [
  {
    name: "create_ticket",
    description: "Create a maintenance ticket for a property",
    parameters: {
      type: "object",
      properties: {
        propertyId: { type: "string", format: "uuid" },
        title: { type: "string" },
        description: { type: "string" },
        priority: { type: "string", enum: ["low", "medium", "high", "urgent"] },
      },
      required: ["propertyId", "title", "description"],
    },
    execute: async (args, env) => {
      const db = (await import("../db")).createDb(env);
      const { flags } = await import("../db/schema");
      
      const [flag] = await db.insert(flags).values({
        property_id: args.propertyId,
        type: "maintenance",
        title: args.title,
        note: args.description,
        priority: args.priority || "normal",
        status: "open",
        timestamp: new Date().toISOString(),
        source: "agent",
      } as any).returning();
      
      return { success: true, ticketId: flag.id };
    },
  },
  {
    name: "lookup_property",
    description: "Look up property details by ID",
    parameters: {
      type: "object",
      properties: {
        propertyId: { type: "string", format: "uuid" },
      },
      required: ["propertyId"],
    },
    execute: async (args, env) => {
      const db = (await import("../db")).createDb(env);
      const { properties } = await import("../db/schema");
      const { eq } = await import("drizzle-orm");
      
      const [prop] = await db.select().from(properties).where(eq(properties.id, args.propertyId)).limit(1);
      return prop || { error: "Property not found" };
    },
  },
  {
    name: "lookup_tenant",
    description: "Look up tenant details by ID",
    parameters: {
      type: "object",
      properties: {
        tenantId: { type: "string", format: "uuid" },
      },
      required: ["tenantId"],
    },
    execute: async (args, env) => {
      const db = (await import("../db")).createDb(env);
      const { tenants } = await import("../db/schema");
      const { eq } = await import("drizzle-orm");
      
      const [tenant] = await db.select().from(tenants).where(eq(tenants.id, args.tenantId)).limit(1);
      return tenant || { error: "Tenant not found" };
    },
  },
  {
    name: "create_dispatch",
    description: "Create a vendor dispatch for a flag",
    parameters: {
      type: "object",
      properties: {
        flagId: { type: "string", format: "uuid" },
        vendorId: { type: "string", format: "uuid" },
        priority: { type: "string", enum: ["low", "medium", "high", "urgent"] },
      },
      required: ["flagId", "vendorId"],
    },
    execute: async (args, env) => {
      const db = (await import("../db")).createDb(env);
      const { dispatches } = await import("../db/schema");
      
      const [dispatch] = await db.insert(dispatches).values({
        flag_id: args.flagId,
        vendor_id: args.vendorId,
        status: "assigned",
        priority: args.priority || "medium",
        description: "Created via agent",
        timestamp: new Date().toISOString(),
      } as any).returning();
      
      return { success: true, dispatchId: dispatch.id };
    },
  },
  {
    name: "get_audit_trail",
    description: "Get audit trail for a resource",
    parameters: {
      type: "object",
      properties: {
        resourceType: { type: "string" },
        resourceId: { type: "string" },
      },
      required: ["resourceType", "resourceId"],
    },
    execute: async (args, env) => {
      const { AuditLogService } = await import("../services/audit_log_service");
      const logs = await AuditLogService.getResourceTrail(env, args.resourceType, args.resourceId);
      return { logs };
    },
  },
];

export async function executeTool(name: string, args: Record<string, any>, env: AppEnv["Bindings"]): Promise<any> {
  const tool = AGENT_TOOLS.find(t => t.name === name);
  if (!tool) {
    throw new Error(`Tool not found: ${name}`);
  }
  return tool.execute(args, env);
}
