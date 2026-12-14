import { createDb } from "../db";
import { auditLogs } from "../db/schema/audit_logs";
import { eq, desc, and, count, gte, lte, SQL } from "drizzle-orm";
import type { AppEnv } from "../lib/env";

export interface AuditLogEntry {
  id: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  oldValues: Record<string, any> | null;
  newValues: Record<string, any> | null;
  metadata: Record<string, any> | null;
  ipAddress: string | null;
  userAgent: string | null;
  correlationId: string | null;
  createdAt: string;
}

export class AuditLogService {
  /**
   * Log an audit entry
   */
  static async log(env: AppEnv["Bindings"], data: {
    userId: string;
    action: string;
    resourceType: string;
    resourceId: string;
    oldValues?: Record<string, any>;
    newValues?: Record<string, any>;
    metadata?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    correlationId?: string;
  }): Promise<AuditLogEntry> {
    const db = createDb(env);
    
    const [entry] = await db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      userId: data.userId,
      action: data.action,
      resourceType: data.resourceType,
      resourceId: data.resourceId,
      oldValues: data.oldValues ?? null,
      newValues: data.newValues ?? null,
      metadata: data.metadata ?? null,
      ipAddress: data.ipAddress ?? null,
      userAgent: data.userAgent ?? null,
      correlationId: data.correlationId ?? null,
    } as any).returning();

    return entry as AuditLogEntry;
  }

  /**
   * Get audit logs with filters
   */
  static async getLogs(env: AppEnv["Bindings"], filters: {
    userId?: string;
    action?: string;
    resourceType?: string;
    resourceId?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ data: AuditLogEntry[]; total: number }> {
    const db = createDb(env);
    const conditions: SQL[] = [];

    if (filters.userId) conditions.push(eq(auditLogs.userId, filters.userId));
    if (filters.action) conditions.push(eq(auditLogs.action, filters.action));
    if (filters.resourceType) conditions.push(eq(auditLogs.resourceType, filters.resourceType));
    if (filters.resourceId) conditions.push(eq(auditLogs.resourceId, filters.resourceId));
    if (filters.startDate) conditions.push(gte(auditLogs.createdAt, filters.startDate));
    if (filters.endDate) conditions.push(lte(auditLogs.createdAt, filters.endDate));

    const limit = filters.limit || 100;
    const offset = filters.offset || 0;

    const [data, totalResult] = await Promise.all([
      db.select()
        .from(auditLogs)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(auditLogs.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(auditLogs).where(conditions.length ? and(...conditions) : undefined),
    ]);

    return {
      data: data as AuditLogEntry[],
      total: Number(totalResult[0]?.count || 0),
    };
  }

  /**
   * Get audit trail for a specific resource
   */
  static async getResourceTrail(env: AppEnv["Bindings"], resourceType: string, resourceId: string): Promise<AuditLogEntry[]> {
    const db = createDb(env);
    const logs = await db.select()
      .from(auditLogs)
      .where(and(
        eq(auditLogs.resourceType, resourceType),
        eq(auditLogs.resourceId, resourceId)
      ))
      .orderBy(desc(auditLogs.createdAt));

    return logs as AuditLogEntry[];
  }
}
