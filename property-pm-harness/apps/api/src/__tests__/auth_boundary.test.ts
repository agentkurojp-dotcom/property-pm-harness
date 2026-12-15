import { describe, it, expect, vi, beforeEach } from 'vitest';
import { requireAuth, requireOwnerOrAdmin, requireVendorOrManagerOrAdmin, getCurrentUser } from '../middleware/auth';

describe('Auth Middleware Boundary Tests', () => {
  const mockEnv = {
    ENVIRONMENT: 'development',
    BETTER_AUTH_ISSUER: 'https://auth.example.com',
  };

  describe('requireAuth', () => {
    it('should return 401 for missing Authorization header', async () => {
      const middleware = requireAuth();
      const c = { req: { header: vi.fn().mockReturnValue(undefined) }, set: vi.fn(), env: mockEnv };
      const next = vi.fn();

      await expect(middleware(c, next)).rejects.toThrow('Unauthorized: Missing or invalid token');
    });

    it('should return 401 for invalid token format', async () => {
      const middleware = requireAuth();
      const c = { req: { header: vi.fn().mockReturnValue('InvalidToken') }, set: vi.fn(), env: mockEnv };
      const next = vi.fn();

      await expect(middleware(c, next)).rejects.toThrow('Unauthorized: Missing or invalid token');
    });

    it('should return 401 for invalid/expired token in production', async () => {
      const middleware = requireAuth();
      const c = { req: { header: vi.fn().mockReturnValue('Bearer invalid.token.here') }, set: vi.fn(), env: { ...mockEnv, ENVIRONMENT: 'production' } };
      const next = vi.fn();

      await expect(middleware(c, next)).rejects.toThrow('Unauthorized: Invalid or expired token');
    });

    it('should decode mock token in development', async () => {
      const middleware = requireAuth();
      const mockPayload = btoa(JSON.stringify({ id: 'dev-user', email: 'dev@test.com', role: 'admin' }));
      const c = { req: { header: vi.fn().mockReturnValue(`Bearer ${mockPayload}.signature`) }, set: vi.fn(), env: { ...mockEnv, ENVIRONMENT: 'development' } };
      const next = vi.fn();

      await middleware(c, next);
      expect(c.set).toHaveBeenCalledWith('user', expect.objectContaining({ id: 'dev-user', email: 'dev@test.com', role: 'admin' }));
      expect(next).toHaveBeenCalled();
    });
  });

  describe('requireOwnerOrAdmin', () => {
    it('should return 403 for tenant role', async () => {
      const middleware = requireOwnerOrAdmin();
      const c = { get: vi.fn().mockReturnValue({ id: 'tenant-1', email: 'tenant@test.com', role: 'tenant' }) };
      const next = vi.fn();

      await expect(middleware(c, next)).rejects.toThrow('Forbidden: Insufficient permissions');
    });

    it('should allow owner role', async () => {
      const middleware = requireOwnerOrAdmin();
      const c = { get: vi.fn().mockReturnValue({ id: 'owner-1', email: 'owner@test.com', role: 'owner' }) };
      const next = vi.fn();

      await middleware(c, next);
      expect(next).toHaveBeenCalled();
    });

    it('should allow admin role', async () => {
      const middleware = requireOwnerOrAdmin();
      const c = { get: vi.fn().mockReturnValue({ id: 'admin-1', email: 'admin@test.com', role: 'admin' }) };
      const next = vi.fn();

      await middleware(c, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('requireVendorOrManagerOrAdmin', () => {
    it('should return 403 for tenant role', async () => {
      const middleware = requireVendorOrManagerOrAdmin();
      const c = { get: vi.fn().mockReturnValue({ id: 'tenant-1', email: 'tenant@test.com', role: 'tenant' }) };
      const next = vi.fn();

      await expect(middleware(c, next)).rejects.toThrow('Forbidden: Insufficient permissions');
    });

    it('should allow vendor role', async () => {
      const middleware = requireVendorOrManagerOrAdmin();
      const c = { get: vi.fn().mockReturnValue({ id: 'vendor-1', email: 'vendor@test.com', role: 'vendor' }) };
      const next = vi.fn();

      await middleware(c, next);
      expect(next).toHaveBeenCalled();
    });

    it('should allow manager role', async () => {
      const middleware = requireVendorOrManagerOrAdmin();
      const c = { get: vi.fn().mockReturnValue({ id: 'manager-1', email: 'manager@test.com', role: 'manager' }) };
      const next = vi.fn();

      await middleware(c, next);
      expect(next).toHaveBeenCalled();
    });

    it('should allow admin role', async () => {
      const middleware = requireVendorOrManagerOrAdmin();
      const c = { get: vi.fn().mockReturnValue({ id: 'admin-1', email: 'admin@test.com', role: 'admin' }) };
      const next = vi.fn();

      await middleware(c, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('getCurrentUser', () => {
    it('should return user from context', () => {
      const mockContext = { get: vi.fn().mockReturnValue({ id: '1', email: 'test@test.com', role: 'admin' }) };
      const user = getCurrentUser(mockContext);
      expect(user).toEqual({ id: '1', email: 'test@test.com', role: 'admin' });
      expect(mockContext.get).toHaveBeenCalledWith('user');
    });
  });
});