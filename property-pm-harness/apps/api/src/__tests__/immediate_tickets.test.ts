import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { Hono } from 'hono';
import type { AppEnv } from '../lib/env';

// Use vi.hoisted to create mocks before imports
const mocks = vi.hoisted(() => {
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
  return { mockDb };
});

// Mock before importing the route
vi.mock('../db', () => ({ createDb: vi.fn(() => mocks.mockDb) }));
vi.mock('../db/schema/equipment_flags', () => ({
  equipmentFlags: { id: 'id', propertyId: 'propertyId', unitId: 'unitId', equipmentType: 'equipmentType', equipmentName: 'equipmentName', issueDescription: 'issueDescription', severity: 'severity', status: 'status', vendorId: 'vendorId', photos: 'photos', reportedBy: 'reportedBy', aiAnalysis: 'aiAnalysis', dispatchId: 'dispatchId', estimatedCost: 'estimatedCost', actualCost: 'actualCost', completedAt: 'completedAt', createdAt: 'createdAt', $inferInsert: {} as any },
}));
vi.mock('../db/schema/dispatches', () => ({
  dispatches: { id: 'id', flag_id: 'flag_id', vendor_id: 'vendor_id', status: 'status', timestamp: 'timestamp', $inferInsert: {} as any },
}));
vi.mock('../middleware/auth', () => ({
  requireOwnerOrAdmin: () => async (c: any, next: any) => { c.set('user', { id: 'test-user-id', email: 'test@test.com', role: 'owner' }); await next(); },
  requireAuth: () => async (c: any, next: any) => { c.set('user', { id: 'test-user-id', email: 'test@test.com', role: 'owner' }); await next(); },
  getCurrentUser: (c: any) => c.get('user'),
}));

let immediateTicketsRoute: any;

beforeAll(async () => {
  immediateTicketsRoute = (await import('../routes/immediate_tickets')).default;
});

describe('CAP-001/004: Immediate Tickets Routes', () => {
  const app = new Hono<AppEnv>();
  beforeAll(() => { app.route('/api/immediate-tickets', immediateTicketsRoute); });

  const mockFlag = { id: 'flag-123', propertyId: 'prop-123', unitId: 'unit-123', equipmentType: 'hvac', equipmentName: 'AC Unit', issueDescription: 'Not cooling', severity: 'high', status: 'vendor_assigned', vendorId: 'vendor-123', photos: [], reportedBy: 'user-123', aiAnalysis: 'Immediate ticket: hvac - high', dispatchId: 'dispatch-123', estimatedCost: null, actualCost: null, completedAt: null, createdAt: new Date().toISOString() };
  const mockDispatch = { id: 'dispatch-123', flag_id: 'flag-123', vendor_id: 'vendor-123', status: 'dispatched', timestamp: new Date().toISOString() };

  beforeEach(() => { vi.clearAllMocks(); });

  it('POST should create ticket with 2 table inserts', async () => {
    (mocks.mockDb.returning as any).mockResolvedValueOnce([mockFlag]).mockResolvedValueOnce([mockDispatch]);
    const req = { propertyId: 'prop-123', unitId: 'unit-123', equipmentType: 'hvac', equipmentName: 'AC Unit', issueDescription: 'Not cooling', severity: 'high', vendorId: 'vendor-123', photos: ['https://example.com/photo.jpg'] };
    const res = await app.request('/api/immediate-tickets', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer mock-token' }, body: JSON.stringify(req) });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.flag).toBeDefined();
    expect(body.data.dispatch).toBeDefined();
    expect(mocks.mockDb.insert).toHaveBeenCalledTimes(2);
  });

  it('POST should return 401 without auth', async () => {
    const res = await app.request('/api/immediate-tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ propertyId: 'prop-123', equipmentType: 'hvac', equipmentName: 'AC Unit', issueDescription: 'Not cooling', vendorId: 'vendor-123' }) });
    expect(res.status).toBe(401);
  });

  it('POST should validate required fields', async () => {
    const res = await app.request('/api/immediate-tickets', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer mock-token' }, body: JSON.stringify({}) });
    expect(res.status).toBe(400);
  });

  it('GET should list tickets', async () => {
    (mocks.mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockReturnValue({ limit: vi.fn().mockReturnValue({ offset: vi.fn().mockResolvedValue([mockFlag]) }) }) }) }) });
    (mocks.mockDb.select as any).mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([mockDispatch]) }) });
    const res = await app.request('/api/immediate-tickets', { method: 'GET', headers: { 'Authorization': 'Bearer mock-token' } });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('GET should support pagination', async () => {
    (mocks.mockDb.select as any).mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockReturnValue({ limit: vi.fn().mockReturnValue({ offset: vi.fn().mockResolvedValue([]) }) }) }) }) });
    const res = await app.request('/api/immediate-tickets?limit=10&offset=20', { method: 'GET', headers: { 'Authorization': 'Bearer mock-token' } });
    expect(res.status).toBe(200);
  });

  it('GET should support status filter', async () => {
    (mocks.mockDb.select as any).mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockReturnValue({ limit: vi.fn().mockReturnValue({ offset: vi.fn().mockResolvedValue([]) }) }) }) }) });
    const res = await app.request('/api/immediate-tickets?status=completed', { method: 'GET', headers: { 'Authorization': 'Bearer mock-token' } });
    expect(res.status).toBe(200);
  });
});
