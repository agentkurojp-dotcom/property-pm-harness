import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the auth middleware functions
describe('Auth Middleware', () => {
  it('should export requireAuth, requireOwnerOrAdmin, requireVendorOrManagerOrAdmin, getCurrentUser', async () => {
    const authModule = await import('../middleware/auth');
    
    expect(typeof authModule.requireAuth).toBe('function');
    expect(typeof authModule.requireOwnerOrAdmin).toBe('function');
    expect(typeof authModule.requireVendorOrManagerOrAdmin).toBe('function');
    expect(typeof authModule.getCurrentUser).toBe('function');
    expect(typeof authModule.authMiddleware).toBe('function');
    expect(typeof authModule.optionalAuthMiddleware).toBe('function');
    expect(typeof authModule.requireRole).toBe('function');
  });

  it('requireOwnerOrAdmin should be defined', async () => {
    const authModule = await import('../middleware/auth');
    expect(authModule.requireOwnerOrAdmin).toBeDefined();
  });

  it('requireVendorOrManagerOrAdmin should be defined', async () => {
    const authModule = await import('../middleware/auth');
    expect(authModule.requireVendorOrManagerOrAdmin).toBeDefined();
  });

  it('getCurrentUser should return user from context', async () => {
    const authModule = await import('../middleware/auth');
    const mockContext = { get: vi.fn().mockReturnValue({ id: '1', email: 'test@test.com', role: 'admin' }) };
    const user = authModule.getCurrentUser(mockContext);
    expect(user).toEqual({ id: '1', email: 'test@test.com', role: 'admin' });
    expect(mockContext.get).toHaveBeenCalledWith('user');
  });
});
