import { Hono } from "hono";
import {
  ApproveProposalInputSchema,
  CreateDispatchInputSchema,
  CreateFlagInputSchema,
  CreateProposalInputSchema,
  RejectProposalInputSchema,
  UpdateDispatchInputSchema,
  UpdateFlagStatusInputSchema,
} from "@pm-harness/shared";
import type { AppEnv } from "../types";
import { msg } from "../lib/i18n";
import { lookupActorRole, makeId, prepareAuditStmt, prepareOutboxStmt } from "../lib/audit";

export const flagsRoute = new Hono<AppEnv>();

/* GET /api/flags */
flagsRoute.get("/flags", async (c) => {
  const status = c.req.query("status");
  const type = c.req.query("type");
  const assignee = c.req.query("assignee");
  const propertyId = c.req.query("property_id");
  const q = c.req.query("q");

  const where: string[] = [];
  const binds: unknown[] = [];

  if (status && status !== "すべて") {
    where.push("f.status = ?");
    binds.push(status);
  }
  if (type && type !== "すべて") {
    where.push("f.type = ?");
    binds.push(type);
  }
  if (assignee) {
    where.push("f.assignee_id = ?");
    binds.push(assignee);
  }
  if (propertyId && propertyId !== "すべて") {
    where.push("f.property_id = ?");
    binds.push(propertyId);
  }
  if (q) {
    where.push("(f.title LIKE ? OR f.note LIKE ? OR f.room_number LIKE ?)");
    const like = `%${q}%`;
    binds.push(like, like, like);
  }

  const sql = `
    SELECT f.*,
           p.short_name AS property_short_name,
           t.name AS tenant_name,
           u.name AS assignee_name,
           v.name AS vendor_name
    FROM flags f
    LEFT JOIN properties p ON p.id = f.property_id
    LEFT JOIN tenants t ON t.id = f.tenant_id
    LEFT JOIN users u ON u.id = f.assignee_id
    LEFT JOIN vendors v ON v.id = f.vendor_id
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY f.occurred_at DESC, f.created_at DESC
  `;

  const res = await c.env.DB.prepare(sql).bind(...binds).all();
  return c.json({ items: res.results, lang: c.get("lang") });
});

/* POST /api/flags */
flagsRoute.post("/flags", async (c) => {
  const lang = c.get("lang");
  const parsed = CreateFlagInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;
  const id = makeId("f");
  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  const initialStatus = d.is_emergency_bypass ? "IN_PROGRESS" : "RECEIVED";
  const actorRole = await lookupActorRole(c.env.DB, d.actor_id);

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `INSERT INTO flags
       (id, type, title, property_id, room_number, tenant_id, assignee_id, status, priority, source, occurred_at, current_proposal_version, is_emergency_bypass, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    ).bind(
      id,
      d.type,
      d.title,
      d.property_id,
      d.room_number ?? null,
      d.tenant_id ?? null,
      d.assignee_id ?? "u02",
      initialStatus,
      d.priority,
      d.source,
      nowStr,
      d.is_emergency_bypass ? 1 : 0,
      d.note ?? null
    ),
    prepareAuditStmt(c.env.DB, {
      entityType: "flag",
      entityId: id,
      action: d.is_emergency_bypass ? "EMERGENCY_BYPASS" : "CREATE",
      actorId: d.actor_id,
      actorRole,
      after: { id, type: d.type, title: d.title, status: initialStatus, is_emergency_bypass: d.is_emergency_bypass },
      reason: d.is_emergency_bypass ? "緊急バイパス基準により即時進行" : "新規フラグ受付",
      requestId: c.get("requestId"),
    }),
  ];

  if (d.is_emergency_bypass) {
    stmts.push(
      prepareOutboxStmt(c.env.DB, {
        aggregateType: "flag",
        aggregateId: id,
        eventType: "EMERGENCY_BYPASS_ESCALATION",
        payload: { flag_id: id, title: d.title, property_id: d.property_id, priority: d.priority },
        idempotencyKey: `emg_${id}`,
      })
    );
  }

  await c.env.DB.batch(stmts);
  const created = await c.env.DB.prepare("SELECT * FROM flags WHERE id = ?").bind(id).first();
  return c.json({ item: created }, 201);
});
/* GET /api/flags/:id */
flagsRoute.get("/flags/:id", async (c) => {
  const lang = c.get("lang");
  const id = c.req.param("id");

  const flag = await c.env.DB.prepare(
    `SELECT f.*,
            p.short_name AS property_short_name, p.contract_type,
            t.name AS tenant_name, t.line_id AS tenant_line_id,
            u.name AS assignee_name,
            v.name AS vendor_name
     FROM flags f
     LEFT JOIN properties p ON p.id = f.property_id
     LEFT JOIN tenants t ON t.id = f.tenant_id
     LEFT JOIN users u ON u.id = f.assignee_id
     LEFT JOIN vendors v ON v.id = f.vendor_id
     WHERE f.id = ?`
  )
    .bind(id)
    .first();

  if (!flag) {
    return c.json({ error: msg("NOT_FOUND", lang) }, 404);
  }

  const [proposals, dispatches, audits] = await Promise.all([
    c.env.DB.prepare("SELECT * FROM proposals WHERE flag_id = ? ORDER BY version DESC").bind(id).all(),
    c.env.DB.prepare(
      `SELECT d.*, v.name AS vendor_name, v.trade AS vendor_trade
       FROM vendor_dispatches d
       LEFT JOIN vendors v ON v.id = d.vendor_id
       WHERE d.flag_id = ?
       ORDER BY d.dispatched_at DESC`
    )
      .bind(id)
      .all(),
    c.env.DB.prepare(
      `SELECT * FROM audit_logs
       WHERE (entity_type = 'flag' AND entity_id = ?)
          OR (entity_type = 'proposal' AND entity_id IN (SELECT id FROM proposals WHERE flag_id = ?))
          OR (entity_type = 'vendor_dispatch' AND entity_id IN (SELECT id FROM vendor_dispatches WHERE flag_id = ?))
       ORDER BY created_at DESC`
    )
      .bind(id, id, id)
      .all(),
  ]);

  return c.json({
    item: flag,
    proposals: proposals.results,
    dispatches: dispatches.results,
    audit_logs: audits.results,
  });
});
/* PATCH /api/flags/:id/status */
flagsRoute.patch("/flags/:id/status", async (c) => {
  const lang = c.get("lang");
  const id = c.req.param("id");
  const parsed = UpdateFlagStatusInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;

  const current = await c.env.DB.prepare("SELECT * FROM flags WHERE id = ?").bind(id).first<Record<string, unknown>>();
  if (!current) {
    return c.json({ error: msg("NOT_FOUND", lang) }, 404);
  }
  const actorRole = await lookupActorRole(c.env.DB, d.actor_id);

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE flags
       SET status = ?,
           assignee_id = COALESCE(?, assignee_id),
           vendor_id = COALESCE(?, vendor_id),
           updated_at = datetime('now')
       WHERE id = ?`
    ).bind(d.status, d.assignee_id ?? null, d.vendor_id ?? null, id),
    prepareAuditStmt(c.env.DB, {
      entityType: "flag",
      entityId: id,
      action: "STATUS_CHANGE",
      actorId: d.actor_id,
      actorRole,
      before: { status: current.status, assignee_id: current.assignee_id, vendor_id: current.vendor_id },
      after: { status: d.status, assignee_id: d.assignee_id ?? current.assignee_id, vendor_id: d.vendor_id ?? current.vendor_id },
      reason: d.reason ?? "ステータス変更",
      requestId: c.get("requestId"),
    }),
  ]);

  const updated = await c.env.DB.prepare("SELECT * FROM flags WHERE id = ?").bind(id).first();
  return c.json({ item: updated });
});

/* GET /api/flags/:flagId/proposals */
flagsRoute.get("/flags/:flagId/proposals", async (c) => {
  const flagId = c.req.param("flagId");
  const res = await c.env.DB.prepare("SELECT * FROM proposals WHERE flag_id = ? ORDER BY version DESC")
    .bind(flagId)
    .all();
  return c.json({ items: res.results });
});

/* POST /api/flags/:flagId/proposals */
flagsRoute.post("/flags/:flagId/proposals", async (c) => {
  const lang = c.get("lang");
  const flagId = c.req.param("flagId");
  const parsed = CreateProposalInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;

  const flag = await c.env.DB.prepare("SELECT * FROM flags WHERE id = ?").bind(flagId).first<Record<string, unknown>>();
  if (!flag) {
    return c.json({ error: msg("NOT_FOUND", lang) }, 404);
  }

  const maxRow = await c.env.DB.prepare("SELECT COALESCE(MAX(version), 0) AS max_v FROM proposals WHERE flag_id = ?")
    .bind(flagId)
    .first<{ max_v: number }>();
  const nextVersion = (maxRow?.max_v ?? 0) + 1;
  const id = `pr_${flagId}_v${nextVersion}`;
  const actorRole = await lookupActorRole(c.env.DB, d.created_by);

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE proposals
       SET status = 'SUPERSEDED', is_locked = 1, updated_at = datetime('now')
       WHERE flag_id = ? AND is_locked = 0 AND status IN ('DRAFT', 'PENDING_SALES')`
    ).bind(flagId),
    c.env.DB.prepare(
      `INSERT INTO proposals
       (id, flag_id, version, status, is_locked, draft_reply, recommended_vendor_id, owner_approval_required, ai_model, prompt_version, confidence, created_by)
       VALUES (?, ?, ?, 'PENDING_SALES', 0, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      flagId,
      nextVersion,
      d.draft_reply,
      d.recommended_vendor_id ?? null,
      d.owner_approval_required ? 1 : 0,
      d.ai_model,
      d.prompt_version,
      d.confidence ?? null,
      d.created_by
    ),
    c.env.DB.prepare(
      `UPDATE flags
       SET current_proposal_version = ?, status = 'PENDING_SALES', updated_at = datetime('now')
       WHERE id = ?`
    ).bind(nextVersion, flagId),
    prepareAuditStmt(c.env.DB, {
      entityType: "proposal",
      entityId: id,
      action: "PROPOSAL_CREATED",
      actorId: d.created_by,
      actorRole,
      after: { id, flag_id: flagId, version: nextVersion, status: "PENDING_SALES" },
      reason: `提案 v${nextVersion} 作成`,
      requestId: c.get("requestId"),
    }),
  ]);

  const created = await c.env.DB.prepare("SELECT * FROM proposals WHERE id = ?").bind(id).first();
  return c.json({ item: created }, 201);
});

/* POST /api/proposals/:id/approve */
flagsRoute.post("/proposals/:id/approve", async (c) => {
  const lang = c.get("lang");
  const id = c.req.param("id");
  const raw = await c.req.json().catch(() => ({}));
  const parsed = ApproveProposalInputSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;

  const proposal = await c.env.DB.prepare("SELECT * FROM proposals WHERE id = ?").bind(id).first<{
    id: string;
    flag_id: string;
    version: number;
    status: string;
    is_locked: number;
    draft_reply: string;
    recommended_vendor_id: string | null;
    owner_approval_required: number;
  }>();

  if (!proposal) {
    return c.json({ error: msg("NOT_FOUND", lang) }, 404);
  }

  const flag = await c.env.DB.prepare("SELECT * FROM flags WHERE id = ?")
    .bind(proposal.flag_id)
    .first<{ id: string; current_proposal_version: number; status: string }>();

  if (
    !flag ||
    proposal.is_locked === 1 ||
    !["DRAFT", "PENDING_SALES"].includes(proposal.status) ||
    proposal.version !== d.expected_version ||
    flag.current_proposal_version !== d.expected_version
  ) {
    return c.json({ error: msg("VERSION_CONFLICT", lang) }, 409);
  }

  const lockToken = makeId("lock");
  const needsOwner = proposal.owner_approval_required === 1 && !d.skip_owner_approval;
  const nextProposalStatus = needsOwner ? "APPROVED" : "LOCKED";
  const nextFlagStatus = needsOwner ? "PENDING_OWNER" : proposal.recommended_vendor_id ? "VENDOR_DISPATCHING" : "IN_PROGRESS";

  const lockRes = await c.env.DB.prepare(
    `UPDATE proposals
     SET status = ?,
         is_locked = 1,
         lock_token = ?,
         draft_reply = COALESCE(?, draft_reply),
         owner_approval_skipped = ?,
         owner_skip_reason = ?,
         approved_by = ?,
         approved_at = datetime('now'),
         updated_at = datetime('now')
     WHERE id = ? AND version = ? AND is_locked = 0 AND status IN ('DRAFT', 'PENDING_SALES')`
  )
    .bind(
      nextProposalStatus,
      lockToken,
      d.edited_reply ?? null,
      d.skip_owner_approval ? 1 : 0,
      d.skip_owner_approval ? d.skip_reason ?? null : null,
      d.actor_id,
      id,
      d.expected_version
    )
    .run();

  if ((lockRes.meta.changes ?? 0) !== 1) {
    return c.json({ error: msg("VERSION_CONFLICT", lang) }, 409);
  }

  const actorRole = await lookupActorRole(c.env.DB, d.actor_id);
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `UPDATE flags
       SET status = ?,
           vendor_id = COALESCE(?, vendor_id),
           updated_at = datetime('now')
       WHERE id = ?`
    ).bind(nextFlagStatus, proposal.recommended_vendor_id, flag.id),
    prepareAuditStmt(c.env.DB, {
      entityType: "proposal",
      entityId: id,
      action: "PROPOSAL_APPROVED",
      actorId: d.actor_id,
      actorRole,
      before: { status: proposal.status, version: proposal.version, is_locked: 0 },
      after: { status: nextProposalStatus, version: proposal.version, is_locked: 1, lock_token: lockToken },
      reason: "担当者が提案を承認・バージョンロック",
      requestId: c.get("requestId"),
    }),
    prepareOutboxStmt(c.env.DB, {
      aggregateType: "proposal",
      aggregateId: id,
      eventType: needsOwner ? "OWNER_APPROVAL_REQUESTED" : "PROPOSAL_APPROVED_DISPATCH",
      payload: { flag_id: flag.id, proposal_id: id, version: proposal.version, lock_token: lockToken },
      idempotencyKey: `approve_${id}_v${proposal.version}`,
    }),
  ];

  if (d.skip_owner_approval) {
    stmts.push(
      prepareAuditStmt(c.env.DB, {
        entityType: "proposal",
        entityId: id,
        action: "OWNER_APPROVAL_SKIPPED",
        actorId: d.actor_id,
        actorRole,
        before: { owner_approval_skipped: 0 },
        after: { owner_approval_skipped: 1 },
        skipReason: d.skip_reason ?? null,
        reason: "権限者によるオーナー承認スキップ",
        requestId: c.get("requestId"),
      })
    );
  }

  await c.env.DB.batch(stmts);
  const updated = await c.env.DB.prepare("SELECT * FROM proposals WHERE id = ?").bind(id).first();
  return c.json({ item: updated, flag_status: nextFlagStatus });
});

/* POST /api/proposals/:id/reject */
flagsRoute.post("/proposals/:id/reject", async (c) => {
  const lang = c.get("lang");
  const id = c.req.param("id");
  const parsed = RejectProposalInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;

  const proposal = await c.env.DB.prepare("SELECT * FROM proposals WHERE id = ?").bind(id).first<{
    id: string;
    flag_id: string;
    version: number;
    status: string;
    is_locked: number;
  }>();

  if (!proposal) {
    return c.json({ error: msg("NOT_FOUND", lang) }, 404);
  }
  if (proposal.is_locked === 1 || proposal.version !== d.expected_version) {
    return c.json({ error: msg("VERSION_CONFLICT", lang) }, 409);
  }

  const rejRes = await c.env.DB.prepare(
    `UPDATE proposals
     SET status = 'SUPERSEDED', is_locked = 1, rejected_reason = ?, updated_at = datetime('now')
     WHERE id = ? AND version = ? AND is_locked = 0`
  )
    .bind(d.rejected_reason, id, d.expected_version)
    .run();

  if ((rejRes.meta.changes ?? 0) !== 1) {
    return c.json({ error: msg("VERSION_CONFLICT", lang) }, 409);
  }

  const actorRole = await lookupActorRole(c.env.DB, d.actor_id);
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE flags SET status = 'NEEDS_REVISION', updated_at = datetime('now') WHERE id = ?").bind(
      proposal.flag_id
    ),
    prepareAuditStmt(c.env.DB, {
      entityType: "proposal",
      entityId: id,
      action: "PROPOSAL_REJECTED",
      actorId: d.actor_id,
      actorRole,
      before: { status: proposal.status, version: proposal.version },
      after: { status: "SUPERSEDED", version: proposal.version, is_locked: 1 },
      reason: d.rejected_reason,
      requestId: c.get("requestId"),
    }),
  ]);

  const updated = await c.env.DB.prepare("SELECT * FROM proposals WHERE id = ?").bind(id).first();
  return c.json({ item: updated, flag_status: "NEEDS_REVISION" });
});

/* GET /api/flags/:flagId/dispatches */
flagsRoute.get("/flags/:flagId/dispatches", async (c) => {
  const flagId = c.req.param("flagId");
  const res = await c.env.DB.prepare(
    `SELECT d.*, v.name AS vendor_name, v.trade AS vendor_trade
     FROM vendor_dispatches d
     LEFT JOIN vendors v ON v.id = d.vendor_id
     WHERE d.flag_id = ?
     ORDER BY d.dispatched_at DESC`
  )
    .bind(flagId)
    .all();
  return c.json({ items: res.results });
});

/* POST /api/flags/:flagId/dispatches */
flagsRoute.post("/flags/:flagId/dispatches", async (c) => {
  const lang = c.get("lang");
  const flagId = c.req.param("flagId");
  const parsed = CreateDispatchInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;
  const id = makeId("d");
  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  const actorRole = await lookupActorRole(c.env.DB, d.actor_id);

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO vendor_dispatches
       (id, flag_id, proposal_id, vendor_id, status, quote_text, quote_amount, currency, dispatched_at, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      flagId,
      d.proposal_id ?? null,
      d.vendor_id,
      d.status,
      d.quote_text ?? null,
      d.quote_amount ?? null,
      d.currency,
      nowStr,
      d.note ?? null
    ),
    prepareAuditStmt(c.env.DB, {
      entityType: "vendor_dispatch",
      entityId: id,
      action: "DISPATCH_SENT",
      actorId: d.actor_id,
      actorRole,
      after: { id, flag_id: flagId, vendor_id: d.vendor_id, status: d.status },
      reason: "業者手配レコード登録",
      requestId: c.get("requestId"),
    }),
    prepareOutboxStmt(c.env.DB, {
      aggregateType: "vendor_dispatch",
      aggregateId: id,
      eventType: "VENDOR_DISPATCH_CREATED",
      payload: { dispatch_id: id, flag_id: flagId, vendor_id: d.vendor_id, status: d.status },
      idempotencyKey: `disp_${id}`,
    }),
  ]);

  const created = await c.env.DB.prepare(
    `SELECT d.*, v.name AS vendor_name FROM vendor_dispatches d LEFT JOIN vendors v ON v.id = d.vendor_id WHERE d.id = ?`
  )
    .bind(id)
    .first();
  return c.json({ item: created }, 201);
});

/* PATCH /api/dispatches/:id */
flagsRoute.patch("/dispatches/:id", async (c) => {
  const lang = c.get("lang");
  const id = c.req.param("id");
  const parsed = UpdateDispatchInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;

  const existing = await c.env.DB.prepare("SELECT * FROM vendor_dispatches WHERE id = ?")
    .bind(id)
    .first<{ id: string; flag_id: string; vendor_id: string; status: string }>();
  if (!existing) {
    return c.json({ error: msg("NOT_FOUND", lang) }, 404);
  }

  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  const actorRole = await lookupActorRole(c.env.DB, d.actor_id);
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `UPDATE vendor_dispatches
       SET status = ?,
           quote_text = COALESCE(?, quote_text),
           quote_amount = COALESCE(?, quote_amount),
           note = COALESCE(?, note),
           responded_at = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).bind(d.status, d.quote_text ?? null, d.quote_amount ?? null, d.note ?? null, nowStr, id),
    prepareAuditStmt(c.env.DB, {
      entityType: "vendor_dispatch",
      entityId: id,
      action: d.status === "SELECTED" ? "DISPATCH_SELECTED" : "UPDATE",
      actorId: d.actor_id,
      actorRole,
      before: { status: existing.status },
      after: { status: d.status, quote_text: d.quote_text ?? null },
      reason: d.status === "SELECTED" ? "業者選定確定" : "手配ステータス更新",
      requestId: c.get("requestId"),
    }),
  ];

  if (d.status === "SELECTED") {
    stmts.push(
      c.env.DB.prepare(
        "UPDATE flags SET vendor_id = ?, status = 'IN_PROGRESS', updated_at = datetime('now') WHERE id = ?"
      ).bind(existing.vendor_id, existing.flag_id)
    );
  }

  await c.env.DB.batch(stmts);
  const updated = await c.env.DB.prepare(
    `SELECT d.*, v.name AS vendor_name FROM vendor_dispatches d LEFT JOIN vendors v ON v.id = d.vendor_id WHERE d.id = ?`
  )
    .bind(id)
    .first();
  return c.json({ item: updated });
});
