import type { AppEnv } from "../lib/env";

/**
 * Agent state management for Durable Object
 */
export interface AgentState {
  sessionId: string;
  userId: string;
  context: Record<string, any>;
  history: Array<{ role: string; content: string; timestamp: string }>;
  createdAt: string;
  updatedAt: string;
}

export class AgentStateManager {
  private state: DurableObjectState;
  private env: AppEnv["Bindings"];

  constructor(state: DurableObjectState, env: AppEnv["Bindings"]) {
    this.state = state;
    this.env = env;
  }

  async getAgentState(sessionId: string): Promise<AgentState | null> {
    return (await this.state.storage.get(`agent:${sessionId}`)) || null;
  }

  async setAgentState(sessionId: string, agentState: AgentState): Promise<void> {
    await this.state.storage.put(`agent:${sessionId}`, agentState);
  }

  async updateAgentContext(sessionId: string, context: Record<string, any>): Promise<AgentState | null> {
    const current = await this.getAgentState(sessionId);
    if (!current) return null;

    const updated = { ...current, context, updatedAt: new Date().toISOString() };
    await this.setAgentState(sessionId, updated);
    return updated;
  }

  async addToHistory(sessionId: string, role: string, content: string): Promise<AgentState | null> {
    const current = await this.getAgentState(sessionId);
    if (!current) return null;

    const updated = {
      ...current,
      history: [...current.history, { role, content, timestamp: new Date().toISOString() }],
      updatedAt: new Date().toISOString(),
    };
    await this.setAgentState(sessionId, updated);
    return updated;
  }

  async deleteAgentState(sessionId: string): Promise<void> {
    await this.state.storage.delete(`agent:${sessionId}`);
  }
}
