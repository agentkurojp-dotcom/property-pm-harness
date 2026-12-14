import { createDb } from "../db";
import { equipmentFlags } from "../db/schema/equipment_flags";
import { eq, desc, and, count, SQL } from "drizzle-orm";
import type { AppEnv } from "../lib/env";

type EquipmentType = "hvac" | "plumbing" | "electrical" | "appliance" | "structural" | "other";
type EquipmentSeverity = "low" | "medium" | "high" | "critical";
type EquipmentStatus = "reported" | "triaged" | "vendor_assigned" | "in_progress" | "completed" | "closed";

export interface EquipmentFlagWithDetails {
  id: string;
  propertyId: string;
  unitId: string | null;
  equipmentType: EquipmentType;
  equipmentName: string;
  issueDescription: string;
  severity: EquipmentSeverity;
  status: EquipmentStatus;
  photos: string[];
  aiAnalysis: string | null;
  vendorId: string | null;
  dispatchId: string | null;
  estimatedCost: number | null;
  actualCost: number | null;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export class EquipmentFlagService {
  static async createFlag(env: AppEnv["Bindings"], data: {
    propertyId: string;
    unitId?: string;
    equipmentType: EquipmentType;
    equipmentName: string;
    issueDescription: string;
    severity: EquipmentSeverity;
    photos?: string[];
    reportedBy: string;
  }): Promise<EquipmentFlagWithDetails> {
    const db = createDb(env);
    
    const aiAnalysis = `AI analysis for ${data.equipmentType}: ${data.issueDescription.substring(0, 100)}...`;
    
    const [flag] = await db.insert(equipmentFlags).values({
      id: crypto.randomUUID(),
      propertyId: data.propertyId,
      unitId: data.unitId,
      equipmentType: data.equipmentType,
      equipmentName: data.equipmentName,
      issueDescription: data.issueDescription,
      severity: data.severity,
      status: "reported",
      photos: data.photos || [],
      aiAnalysis,
      reportedBy: data.reportedBy,
    } as any).returning();

    return flag as EquipmentFlagWithDetails;
  }

  static async getFlag(env: AppEnv["Bindings"], id: string): Promise<EquipmentFlagWithDetails | null> {
    const db = createDb(env);
    const [flag] = await db.select().from(equipmentFlags).where(eq(equipmentFlags.id, id)).limit(1);
    return flag as EquipmentFlagWithDetails | null;
  }

  static async listFlags(env: AppEnv["Bindings"], filters: {
    propertyId?: string;
    status?: EquipmentStatus;
    equipmentType?: EquipmentType;
    severity?: EquipmentSeverity;
    vendorId?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ data: EquipmentFlagWithDetails[]; total: number }> {
    const db = createDb(env);
    const conditions: SQL[] = [];

    if (filters.propertyId) conditions.push(eq(equipmentFlags.propertyId, filters.propertyId));
    if (filters.status) conditions.push(eq(equipmentFlags.status, filters.status));
    if (filters.equipmentType) conditions.push(eq(equipmentFlags.equipmentType, filters.equipmentType));
    if (filters.severity) conditions.push(eq(equipmentFlags.severity, filters.severity));
    if (filters.vendorId) conditions.push(eq(equipmentFlags.vendorId, filters.vendorId));

    const limit = filters.limit || 50;
    const offset = filters.offset || 0;

    const [data, totalResult] = await Promise.all([
      db.select()
        .from(equipmentFlags)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(equipmentFlags.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(equipmentFlags).where(conditions.length ? and(...conditions) : undefined),
    ]);

    return {
      data: data as EquipmentFlagWithDetails[],
      total: Number(totalResult[0]?.count || 0),
    };
  }

  static async updateFlag(env: AppEnv["Bindings"], id: string, data: Partial<EquipmentFlagWithDetails>): Promise<EquipmentFlagWithDetails | null> {
    const db = createDb(env);
    const updateData = { ...data, updatedAt: new Date().toISOString() };
    
    const [updated] = await db.update(equipmentFlags)
      .set(updateData as any)
      .where(eq(equipmentFlags.id, id))
      .returning();

    return updated as EquipmentFlagWithDetails | null;
  }

  static async assignVendor(env: AppEnv["Bindings"], id: string, vendorId: string): Promise<EquipmentFlagWithDetails | null> {
    const db = createDb(env);
    const [updated] = await db.update(equipmentFlags)
      .set({
        vendorId,
        status: "vendor_assigned",
        updatedAt: new Date().toISOString(),
      } as any)
      .where(eq(equipmentFlags.id, id))
      .returning();

    return updated as EquipmentFlagWithDetails | null;
  }

  static async completeFlag(env: AppEnv["Bindings"], id: string, actualCost?: number): Promise<EquipmentFlagWithDetails | null> {
    const db = createDb(env);
    const [updated] = await db.update(equipmentFlags)
      .set({
        status: "completed",
        completedAt: new Date().toISOString(),
        actualCost: actualCost ?? null,
        updatedAt: new Date().toISOString(),
      } as any)
      .where(eq(equipmentFlags.id, id))
      .returning();

    return updated as EquipmentFlagWithDetails | null;
  }
}
