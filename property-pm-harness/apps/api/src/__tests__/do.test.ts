import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock DurableObjectState
const mockStorage = new Map();
const mockState = {
  storage: {
    get: vi.fn(async (key: string) => mockStorage.get(key) || null),
    put: vi.fn(async (key: string, value: any) => { mockStorage.set(key, value); }),
    delete: vi.fn(async (key: string) => { mockStorage.delete(key); }),
  },
  waitUntil: vi.fn(),
};

const mockEnv = {
  DB: {},
  ENVIRONMENT: 'development',
};

describe('DO Exports', () => {
  it('should export AgentStateManager', async () => {
    const { AgentStateManager } = await import('../do/agent_state');
    expect(AgentStateManager).toBeDefined();
  });

  it('should export AGENT_TOOLS', async () => {
    const { AGENT_TOOLS } = await import('../do/agent_tools');
    expect(Array.isArray(AGENT_TOOLS)).toBe(true);
    expect(AGENT_TOOLS.length).toBeGreaterThan(0);
    expect(AGENT_TOOLS[0]).toHaveProperty('name');
    expect(AGENT_TOOLS[0]).toHaveProperty('description');
    expect(AGENT_TOOLS[0]).toHaveProperty('parameters');
    expect(AGENT_TOOLS[0]).toHaveProperty('execute');
  });

  it('should export executeTool', async () => {
    const { executeTool } = await import('../do/agent_tools');
    expect(typeof executeTool).toBe('function');
  });
});
