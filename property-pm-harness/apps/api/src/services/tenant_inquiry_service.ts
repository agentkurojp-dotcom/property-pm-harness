import { createDb } from "../db";
import { tenantInquiries } from "../db/schema/tenant_inquiries";
import { eq, desc, and, gte, lte, count, SQL } from "drizzle-orm";
import type { AppEnv } from "../lib/env";

type TenantInquiryCategory = "maintenance" | "billing" | "noise" | "safety" | "other";
type TenantInquiryPriority = "low" | "medium" | "high" | "urgent";
type TenantInquiryStatus = "open" | "triaged" | "in_progress" | "resolved" | "closed";

export interface TenantInquiryWithDetails {
  id: string;
  propertyId: string;
  tenantId: string | null;
  category: TenantInquiryCategory;
  subject: string;
  description: string;
  priority: TenantInquiryPriority;
  status: TenantInquiryStatus;
  aiClassification: string | null;
  aiConfidence: number | null;
  slaDeadline: string | null;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export class TenantInquiryService {
  static async createInquiry(env: AppEnv["Bindings"], data: {
    propertyId: string;
    tenantId: string;
    category: TenantInquiryCategory;
    subject: string;
    description: string;
    priority: TenantInquiryPriority;
  }): Promise<TenantInquiryWithDetails> {
    const db = createDb(env);
    
    const { classification, confidence } = await this.classifyInquiry(data.description, data.category);
    const slaHours = this.getSlaHours(data.priority);
    const slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString();

    const [inquiry] = await db.insert(tenantInquiries).values({
      id: crypto.randomUUID(),
      propertyId: data.propertyId,
      tenantId: data.tenantId,
      category: data.category,
      subject: data.subject,
      description: data.description,
      priority: data.priority,
      status: "open",
      aiClassification: classification,
      aiConfidence: confidence,
      slaDeadline,
    } as any).returning();

    return inquiry as TenantInquiryWithDetails;
  }

  static async classifyInquiry(description: string, suggestedCategory: string): Promise<{
    classification: TenantInquiryCategory;
    confidence: number;
  }> {
    const categories: TenantInquiryCategory[] = ["maintenance", "billing", "noise", "safety", "other"];

    if (categories.includes(suggestedCategory as TenantInquiryCategory)) {
      return { classification: suggestedCategory as TenantInquiryCategory, confidence: 0.85 };
    }

    const desc = description.toLowerCase();
    if (desc.includes("water") || desc.includes("leak") || desc.includes("plumb")) {
      return { classification: "maintenance", confidence: 0.9 };
    }
    if (desc.includes("bill") || desc.includes("payment") || desc.includes("charge")) {
      return { classification: "billing", confidence: 0.9 };
    }
    if (desc.includes("noise") || desc.includes("loud") || desc.includes("party")) {
      return { classification: "noise", confidence: 0.85 };
    }
    if (desc.includes("fire") || desc.includes("smoke") || desc.includes("safe") || desc.includes("security")) {
      return { classification: "safety", confidence: 0.95 };
    }

    return { classification: "other", confidence: 0.6 };
  }

  static getSlaHours(priority: TenantInquiryPriority): number {
    switch (priority) {
      case "urgent": return 2;
      case "high": return 8;
      case "medium": return 24;
      case "low": return 72;
      default: return 24;
    }
  }

  static async getInquiry(env: AppEnv["Bindings"], id: string): Promise<TenantInquiryWithDetails | null> {
    const db = createDb(env);
    const [inquiry] = await db.select().from(tenantInquiries).where(eq(tenantInquiries.id, id)).limit(1);
    return inquiry as TenantInquiryWithDetails | null;
  }

  static async listInquiries(env: AppEnv["Bindings"], filters: {
    tenantId?: string;
    propertyId?: string;
    status?: TenantInquiryStatus;
    category?: TenantInquiryCategory;
    assignedTo?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ data: TenantInquiryWithDetails[]; total: number }> {
    const db = createDb(env);
    const conditions: SQL[] = [];

    if (filters.tenantId) conditions.push(eq(tenantInquiries.tenantId, filters.tenantId));
    if (filters.propertyId) conditions.push(eq(tenantInquiries.propertyId, filters.propertyId));
    if (filters.status) conditions.push(eq(tenantInquiries.status, filters.status));
    if (filters.category) conditions.push(eq(tenantInquiries.category, filters.category));
    if (filters.assignedTo) conditions.push(eq(tenantInquiries.assignedTo, filters.assignedTo));

    const limit = filters.limit || 50;
    const offset = filters.offset || 0;

    const [data, totalResult] = await Promise.all([
      db.select()
        .from(tenantInquiries)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(tenantInquiries.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(tenantInquiries).where(conditions.length ? and(...conditions) : undefined),
    ]);

    return {
      data: data as TenantInquiryWithDetails[],
      total: Number(totalResult[0]?.count || 0),
    };
  }

  static async updateInquiry(env: AppEnv["Bindings"], id: string, data: Partial<TenantInquiryWithDetails>): Promise<TenantInquiryWithDetails | null> {
    const db = createDb(env);
    const updateData = { ...data, updatedAt: new Date().toISOString() };
    
    const [updated] = await db.update(tenantInquiries)
      .set(updateData as any)
      .where(eq(tenantInquiries.id, id))
      .returning();

    return updated as TenantInquiryWithDetails | null;
  }

  static async resolveInquiry(env: AppEnv["Bindings"], id: string): Promise<TenantInquiryWithDetails | null> {
    const db = createDb(env);
    const [updated] = await db.update(tenantInquiries)
      .set({
        status: "resolved",
        resolvedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as any)
      .where(eq(tenantInquiries.id, id))
      .returning();

    return updated as TenantInquiryWithDetails | null;
  }

  static async getOverdueInquiries(env: AppEnv["Bindings"]): Promise<TenantInquiryWithDetails[]> {
    const db = createDb(env);
    const now = new Date().toISOString();
    const inquiries = await db.select()
      .from(tenantInquiries)
      .where(and(
        eq(tenantInquiries.status, "open"),
        lte(tenantInquiries.slaDeadline, now)
      ))
      .orderBy(tenantInquiries.slaDeadline);

    return inquiries as TenantInquiryWithDetails[];
  }

  static async assignInquiry(env: AppEnv["Bindings"], id: string, assigneeId: string): Promise<TenantInquiryWithDetails | null> {
    const db = createDb(env);
    const [updated] = await db.update(tenantInquiries)
      .set({
        assignedTo: assigneeId,
        status: "in_progress",
        updatedAt: new Date().toISOString(),
      } as any)
      .where(eq(tenantInquiries.id, id))
      .returning();

    return updated as TenantInquiryWithDetails | null;
  }
}
