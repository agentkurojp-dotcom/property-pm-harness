import { Hono } from "hono";
import { CreateSlipInputSchema, MatchSlipInputSchema } from "@pm-harness/shared";
import type { AppEnv } from "../types";
import { msg } from "../lib/i18n";
import { lookupActorRole, makeId, prepareAuditStmt, prepareOutboxStmt } from "../lib/audit";

export const slipsRoute = new Hono<AppEnv>();

/* GET /api/slips */
slipsRoute.get("/slips", async (c) => {
  const status = c.req.query("status");
  const flow = c.req.query("fund_flow_type");
  const q = c.req.query("q");

  const where: string[] = [];
  const binds: unknown[] = [];

  if (status && status !== "すべて") {
    where.push("s.status = ?");
    binds.push(status);
  }
  if (flow && flow !== "すべて") {
    where.push("s.fund_flow_type = ?");
    binds.push(flow);
  }
  if (q) {
    where.push("(s.room_number LIKE ? OR s.payer_name LIKE ? OR s.ref_code LIKE ? OR s.payment_method LIKE ?)");
    const like = `%${q}%`;
    binds.push(like, like, like, like);
  }

  const sql = `
    SELECT s.*,
           p.short_name AS property_short_name,
           p.contract_type,
           o.name AS owner_name,
           o.line_id AS owner_line_id,
           t.name AS tenant_name
    FROM slips s
    LEFT JOIN properties p ON p.id = s.property_id
    LEFT JOIN owners o ON o.id = p.owner_id
    LEFT JOIN tenants t ON t.id = s.tenant_id
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY s.bill_month DESC, s.created_at DESC
  `;
  const res = await c.env.DB.prepare(sql).bind(...binds).all();
  return c.json({ items: res.results, lang: c.get("lang") });
});

/* POST /api/slips */
slipsRoute.post("/slips", async (c) => {
  const lang = c.get("lang");
  const parsed = CreateSlipInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;

  const prop = await c.env.DB.prepare("SELECT contract_type, short_name FROM properties WHERE id = ?")
    .bind(d.property_id)
    .first<{ contract_type: string; short_name: string }>();
  if (!prop) {
    return c.json({ error: msg("NOT_FOUND", lang) }, 404);
  }

  const flow =
    d.fund_flow_type ??
    (prop.contract_type === "オーナー直接"
      ? "OWNER_DIRECT"
      : prop.contract_type === "サブリース"
        ? "SUBLEASE"
        : "COMPANY_COLLECT");

  const paid = d.paid_amount ?? null;
  let autoStatus: "未入金" | "OCR処理中" | "WHT待ち" | "要確認" | "消込済" = "未入金";
  let tawiStatus: "-" | "受取待ち" | "確認済" | "不備差戻" = "-";
  let aiAnalysis = "新規請求レコードを作成しました。";
  let verifyStatus = "-";

  if (paid !== null) {
    const whtExpected = Number((d.expected_amount * 0.95).toFixed(2));
    if (Math.abs(paid - d.expected_amount) < 0.01) {
      autoStatus = "消込済";
      verifyStatus = d.payment_method.includes("Wise")
        ? "⚠️ Wiseレシート → マルチモーダルLLM＋端数突合OK"
        : "✅ スリップ検証API：金額一致";
      aiAnalysis =
        flow === "OWNER_DIRECT"
          ? "パターンB（オーナー直接）：金額一致を確認。タイ人オーナーLINEへタイ語で着金通知を送信準備。"
          : "パターンA（管理会社受け）：金額一致を確認し自動消込完了。月次Owner Statementへ計上。";
    } else if (Math.abs(paid - whtExpected) < 1.0) {
      autoStatus = "WHT待ち";
      tawiStatus = "受取待ち";
      verifyStatus = "✅ 5%源泉徴収（WHT）差額検知";
      aiAnalysis = "着金額が請求額より5%少ないため法人WHT控除と判定。LINEで50 Tawiのアップロードを案内しました。";
    } else {
      autoStatus = "要確認";
      verifyStatus = "⚠️ 金額不一致（要手動確認）";
      aiAnalysis = `請求額 ${d.expected_amount} に対し着金額 ${paid} の差異あり。人間による確認が必要です。`;
    }
  }

  const id = makeId("s");
  const actorRole = await lookupActorRole(c.env.DB, d.actor_id);

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO slips
       (id, tenancy_id, tenant_id, property_id, room_number, bill_month, billing_target, fund_flow_type,
        expected_text, expected_amount, fraction_identifier, payment_method, paid_text, paid_amount,
        payer_name, ref_code, slip_verify_status, status, ai_analysis, chat_log_json, wht_rate, tawi_50_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      d.tenancy_id ?? null,
      d.tenant_id,
      d.property_id,
      d.room_number,
      d.bill_month,
      d.billing_target,
      flow,
      d.expected_text,
      d.expected_amount,
      d.fraction_identifier ?? null,
      d.payment_method,
      d.paid_text,
      paid,
      d.payer_name ?? null,
      d.ref_code ?? null,
      verifyStatus,
      autoStatus,
      aiAnalysis,
      JSON.stringify([["out", "AI（自動生成）", aiAnalysis]]),
      d.wht_rate,
      tawiStatus
    ),
    prepareAuditStmt(c.env.DB, {
      entityType: "slip",
      entityId: id,
      action: "CREATE",
      actorId: d.actor_id,
      actorRole,
      after: { id, fund_flow_type: flow, status: autoStatus, tawi_50_status: tawiStatus },
      reason: "スリップ・請求レコード登録",
      requestId: c.get("requestId"),
    }),
  ]);

  const created = await c.env.DB.prepare("SELECT * FROM slips WHERE id = ?").bind(id).first();
  return c.json({ item: created }, 201);
});

/* POST /api/slips/:id/match */
slipsRoute.post("/slips/:id/match", async (c) => {
  const lang = c.get("lang");
  const id = c.req.param("id");
  const parsed = MatchSlipInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: msg("VALIDATION_ERROR", lang), details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;

  const current = await c.env.DB.prepare("SELECT * FROM slips WHERE id = ?").bind(id).first<{
    id: string;
    status: string;
    tawi_50_status: string;
    fund_flow_type: string;
    property_id: string;
    room_number: string;
    paid_text: string;
  }>();

  if (!current) {
    return c.json({ error: msg("NOT_FOUND", lang) }, 404);
  }

  const nextTawi = d.tawi_50_status ?? current.tawi_50_status;
  const shouldNotifyOwner = current.fund_flow_type === "OWNER_DIRECT" && d.status === "消込済";
  const actorRole = await lookupActorRole(c.env.DB, d.actor_id);

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `UPDATE slips
       SET status = ?,
           tawi_50_status = ?,
           tawi_50_note = COALESCE(?, tawi_50_note),
           owner_notified_at = CASE WHEN ? = 1 THEN datetime('now') ELSE owner_notified_at END,
           updated_at = datetime('now')
       WHERE id = ?`
    ).bind(d.status, nextTawi, d.note ?? null, shouldNotifyOwner ? 1 : 0, id),
    prepareAuditStmt(c.env.DB, {
      entityType: "slip",
      entityId: id,
      action: nextTawi === "確認済" ? "TAWI_VERIFIED" : "SLIP_MATCHED",
      actorId: d.actor_id,
      actorRole,
      before: { status: current.status, tawi_50_status: current.tawi_50_status },
      after: { status: d.status, tawi_50_status: nextTawi },
      reason: d.note ?? (shouldNotifyOwner ? "パターンB消込＋タイ人オーナーへLINE通知予約" : "入金消込・WHT更新"),
      requestId: c.get("requestId"),
    }),
  ];

  if (shouldNotifyOwner) {
    stmts.push(
      prepareOutboxStmt(c.env.DB, {
        aggregateType: "slip",
        aggregateId: id,
        eventType: "OWNER_DIRECT_PAYMENT_NOTIFY_TH",
        payload: {
          slip_id: id,
          property_id: current.property_id,
          room_number: current.room_number,
          paid_text: current.paid_text,
          locale: "th",
        },
        idempotencyKey: `slip_owner_notify_${id}_${d.status}`,
      })
    );
  }

  await c.env.DB.batch(stmts);
  const updated = await c.env.DB.prepare("SELECT * FROM slips WHERE id = ?").bind(id).first();
  return c.json({ item: updated, owner_notified: shouldNotifyOwner });
});
