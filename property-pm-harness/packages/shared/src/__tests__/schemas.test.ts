import { describe, it, expect } from "vitest";
import { ApproveProposalInputSchema, RejectProposalInputSchema } from "../index";

describe("ApproveProposalInputSchema", () => {
  it("skip_owner_approval=false の場合は skip_reason なしで通過する", () => {
    const res = ApproveProposalInputSchema.safeParse({
      actor_id: "u02",
      expected_version: 2,
      skip_owner_approval: false,
    });
    expect(res.success).toBe(true);
  });

  it("skip_owner_approval=true で skip_reason が未指定の場合はエラーになる", () => {
    const res = ApproveProposalInputSchema.safeParse({
      actor_id: "u02",
      expected_version: 2,
      skip_owner_approval: true,
    });
    expect(res.success).toBe(false);
  });

  it("skip_owner_approval=true で skip_reason が5文字未満の場合はエラーになる", () => {
    const res = ApproveProposalInputSchema.safeParse({
      actor_id: "u02",
      expected_version: 2,
      skip_owner_approval: true,
      skip_reason: "急ぎ",
    });
    expect(res.success).toBe(false);
  });

  it("skip_owner_approval=true で skip_reason が5文字以上の場合は通過する", () => {
    const res = ApproveProposalInputSchema.safeParse({
      actor_id: "u01",
      expected_version: 2,
      skip_owner_approval: true,
      skip_reason: "緊急漏水のため事後報告とする",
    });
    expect(res.success).toBe(true);
  });
});

describe("RejectProposalInputSchema", () => {
  it("rejected_reason が空の場合はエラーになる", () => {
    const res = RejectProposalInputSchema.safeParse({
      actor_id: "u02",
      expected_version: 1,
      rejected_reason: "",
    });
    expect(res.success).toBe(false);
  });
});