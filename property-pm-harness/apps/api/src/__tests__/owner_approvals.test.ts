import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { createDb } from '../db';
import type { AppEnv } from '../lib/env';

const mockDb = {
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  offset: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  returning: vi.fn().mockResolvedValue([]),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  exec: vi.fn().mockResolvedValue({}),
};

vi.mock('../db', () => ({ createDb: vi.fn(() => mockDb) }));
vi.mock('../db/schema/audit_logs', () => ({
  auditLogs: { id: 'id', userId: 'userId', action: 'action', resourceType: 'resourceType', resourceId: 'resourceId', oldValues: 'oldValues', newValues: 'newValues', metadata: 'metadata', ipAddress: 'ipAddress', userAgent: 'userAgent', correlationId: 'correlationId', createdAt: 'createdAt' },
}));
vi.mock('../middleware/auth', () => ({
  requireOwnerOrAdmin: () => async (c: any, next: any) => { c.set('user', { id: 'test-user-id', email: 'test@test.com', role: 'owner' }); await next(); },
  getCurrentUser: (c: any) => c.get('user'),
}));

import ownerApprovalsRoute from '../routes/owner_approvals';

describe('CAP-002/006: Owner Approvals Routes', () => {
  const app = new Hono<AppEnv>();
  app.route('/api/owner-approvals', ownerApprovalsRoute);

  const mockApproval = { id: 'approval-123', userId: 'user-123', action: 'approval_requested', resourceType: 'property', resourceId: 'prop-123', oldValues: null, newValues: { requestedAction: 'delete', requiredRole: 'owner', payload: { propertyId: 'prop-123' }, reason: 'Need to delete property', status: 'pending', requestedBy: 'user-123' }, metadata: { type: 'approval_request' }, ipAddress: null, userAgent: null, correlationId: null, createdAt: new Date().toISOString() };

  beforeEach(() => { vi.clearAllMocks(); });

  it('POST /api/owner-approvals creates approval', async () => {
    (mockDb.returning as any).mockResolvedValueOnce([mockApproval]);
    const req = { resourceType: 'property', resourceId: 'prop-123', requestedAction: 'delete', requiredRole: 'owner', payload: { propertyId: 'prop-123' }, reason: 'Need to delete property' };
    const res = await app.request('/api/owner-approvals', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer mock-token' }, body: JSON.stringify(req) });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it('POST /api/owner-approvals returns 401 without auth', async () => {
    const res = await app.request('/api/owner-approvals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resourceType: 'property', resourceId: 'prop-123', requestedAction: 'delete', requiredRole: 'owner', payload: {} }) });
    expect(res.status).toBe(401);
  });

  it('GET /api/owner-approvals lists approvals', async () => {
    (mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockReturnValue({ limit: vi.fn().mockReturnValue({ offset: vi.fn().mockResolvedValue([mockApproval]) }) }) }) }) });
    const res = await app.request('/api/owner-approvals', { method: 'GET', headers: { 'Authorization': 'Bearer mock-token' } });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('GET /api/owner-approvals supports filters', async () => {
    (mockDb.select as any).mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockReturnValue({ limit: vi.fn().mockReturnValue({ offset: vi.fn().mockResolvedValue([]) }) }) }) }) });
    const res = await app.request('/api/owner-approvals?status=pending&resourceType=property&limit=5', { method: 'GET', headers: { 'Authorization': 'Bearer mock-token' } });
    expect(res.status).toBe(200);
  });

  it('GET /api/owner-approvals/:id gets single approval', async () => {
    (mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([mockApproval]) }) }) });
    const res = await app.request('/api/owner-approvals/approval-123', { method: 'GET', headers: { 'Authorization': 'Bearer mock-token' } });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.id).toBe('approval-123');
  });

  it('GET /api/owner-approvals/:id returns 404', async () => {
    (mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }) });
    const res = await app.request('/api/owner-approvals/non-existent', { method: 'GET', headers: { 'Authorization': 'Bearer mock-token' } });
    expect(res.status).toBe(404);
  });

  it('POST /api/owner-approvals/:id/decide approves and merges newValues', async () => {
    const existing = { ...mockApproval, newValues: { ...mockApproval.newValues, status: 'pending' } };
    (mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([existing]) }) }) });
    const updated = { ...existing, newValues: { ...existing.newValues, status: 'approved', decidedBy: 'test-user-id', decidedAt: new Date().toISOString(), comment: 'Approved' } };
    (mockDb.returning as any).mockResolvedValueOnce([updated]);
    const res = await app.request('/api/owner-approvals/approval-123/decide', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer mock-token' }, body: JSON.stringify({ approved: true, comment: 'Approved' }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.newValues.status).toBe('approved');
    expect(body.data.newValues.decidedBy).toBe('test-user-id');
    expect(body.data.newValues.comment).toBe('Approved');
  });

  it('POST /api/owner-approvals/:id/decide rejects', async () => {
    const existing = { ...mockApproval, newValues: { ...mockApproval.newValues, status: 'pending' } };
    (mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([existing]) }) }) });
    const updated = { ...existing, newValues: { ...existing.newValues, status: 'rejected', decidedBy: 'test-user-id', decidedAt: new Date().toISOString(), comment: 'Not needed' } };
    (mockDb.returning as any).mockResolvedValueOnce([updated]);
    const res = await app.request('/api/owner-approvals/approval-123/decide', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer mock-token' }, body: JSON.stringify({ approved: false, comment: 'Not needed' }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.newValues.status).toBe('rejected');
  });

  it('POST /api/owner-approvals/:id/decide preserves existing newValues fields', async () => {
    const existing = { ...mockApproval, newValues: { ...mockApproval.newValues, payload: { propertyId: 'prop-123', extraField: 'keep-this' }, status: 'pending' } };
    (mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([existing]) }) }) });
    (mockDb.returning as any).mockResolvedValueOnce([{ ...existing, newValues: { ...existing.newValues, status: 'approved', decidedBy: 'test-user-id', decidedAt: new Date().toISOString() } }]);
    const res = await app.request('/api/owner-approvals/approval-123/decide', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer mock-token' }, body: JSON.stringify({ approved: true }) });
    const body = await res.json();
    expect(body.data.newValues.payload).toEqual({ propertyId: 'prop-123', extraField: 'keep-this' });
    expect(body.data.newValues.reason).toBe('Need to delete property');
  });

  it('POST /api/owner-approvals/:id/decide returns 404 for non-existent', async () => {
    (mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }) });
    const res = await app.request('/api/owner-approvals/non-existent/decide', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer mock-token' }, body: JSON.stringify({ approved: true }) });
    expect(res.status).toBe(404);
  });
});