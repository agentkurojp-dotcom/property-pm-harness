import { describe, it, expect } from 'vitest';
import {
  CreatePropertyInputSchema,
  CreateTenantInputSchema,
  CreateVendorInputSchema,
  CreateFlagInputSchema,
  CreateProposalInputSchema,
  CreateDispatchInputSchema,
  CreateSlipInputSchema,
  LangSchema,
} from './index';

describe('@pm-harness/shared validation', () => {
  it('CreatePropertyInputSchema: valid minimal', () => {
    const input = {
      name: 'テスト物件',
      short_name: 'テスト',
      owner_id: 'ow01',
      rooms_count: 10,
      address: '東京都',
      area: '東京',
      actor_id: 'u01',
    };
    const result = CreatePropertyInputSchema.safeParse(input);
    expect(result.success).toBe(true);
    expect(result.data.contract_type).toBe('管理会社受け'); // default
  });

  it('CreatePropertyInputSchema: invalid missing required', () => {
    const result = CreatePropertyInputSchema.safeParse({ name: 'a' });
    expect(result.success).toBe(false);
  });

  it('CreateTenantInputSchema: valid minimal', () => {
    const input = { name: '山田', phone: '090-1111-2222', actor_id: 'u01' };
    const result = CreateTenantInputSchema.safeParse(input);
    expect(result.success).toBe(true);
    expect(result.data.type).toBe('個人'); // default
  });

  it('CreateVendorInputSchema: valid minimal', () => {
    const input = { name: '業者A', trade: '水道', area: '東京', phone: '03-1111-2222', actor_id: 'u01' };
    const result = CreateVendorInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('CreateFlagInputSchema: valid minimal', () => {
    const input = { type: '水漏れ', title: '漏水', property_id: 'p01', actor_id: 'u01' };
    const result = CreateFlagInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('CreateProposalInputSchema: valid minimal', () => {
    const input = { draft_reply: '返信案', created_by: 'u02' };
    const result = CreateProposalInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('CreateDispatchInputSchema: valid minimal', () => {
    const input = { vendor_id: 'v01', actor_id: 'u02' };
    const result = CreateDispatchInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('CreateSlipInputSchema: valid minimal', () => {
    const input = {
      tenant_id: 't01',
      property_id: 'p01',
      room_number: '101',
      bill_month: '2026-12',
      expected_text: '家賃',
      expected_amount: 50000,
      payment_method: '振込',
      actor_id: 'u04',
    };
    const result = CreateSlipInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('LangSchema: only ja/th/en', () => {
    expect(LangSchema.safeParse('ja').success).toBe(true);
    expect(LangSchema.safeParse('th').success).toBe(true);
    expect(LangSchema.safeParse('en').success).toBe(true);
    expect(LangSchema.safeParse('fr').success).toBe(false);
  });
});