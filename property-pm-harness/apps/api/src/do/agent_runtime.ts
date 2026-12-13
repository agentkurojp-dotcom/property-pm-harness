import { DurableObject } from "cloudflare:workers";
import type { AppEnv } from "../lib/env";
import { AgentStateManager, type AgentState } from "./agent_state";
import { AGENT_TOOLS, executeTool } from "./agent_tools";

interface SessionRequest {
  userId: string;
  context?: Record<string, any>;
}

interface ExecuteRequest {
  sessionId: string;
  toolName: string;
  args: Record<string, any>;
}

/**
 * Agent Runtime Durable Object - Handles AI agent sessions
 * Split from monolithic DO for R-02 compliance (< 150 lines)
 */
export class AgentRuntime extends DurableObject<AppEnv["Bindings"]> {
  private stateManager: AgentStateManager;

  constructor(state: DurableObjectState, env: AppEnv["Bindings"]) {
    super(state, env);
    this.stateManager = new AgentStateManager(state, env);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      switch (true) {
        case path.endsWith("/session"):
          return this.handleSession(request);
        case path.endsWith("/tools"):
          return this.handleTools(request);
        case path.endsWith("/execute"):
          return this.handleExecute(request);
        default:
          return new Response("Not Found", { status: 404 });
      }
    } catch (err) {
      console.error("AgentRuntime error:", err);
      return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  private async handleSession(request: Request): Promise<Response> {
    const sessionId = new URL(request.url).searchParams.get("sessionId") || crypto.randomUUID();

    if (request.method === "GET") {
      const state = await this.stateManager.getAgentState(sessionId);
      return Response.json({ sessionId, state });
    }

    if (request.method === "POST") {
      const { userId, context } = await request.json<SessionRequest>();
      const initialState: AgentState = {
        sessionId,
        userId,
        context: context || {},
        history: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await this.stateManager.setAgentState(sessionId, initialState);
      return Response.json({ sessionId, state: initialState }, { status: 201 });
    }

    if (request.method === "DELETE") {
      await this.stateManager.deleteAgentState(sessionId);
      return Response.json({ success: true });
    }

    return new Response("Method Not Allowed", { status: 405 });
  }

  private async handleTools(request: Request): Promise<Response> {
    if (request.method === "GET") {
      return Response.json({ tools: AGENT_TOOLS.map(t => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      })) });
    }
    return new Response("Method Not Allowed", { status: 405 });
  }

  private async handleExecute(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const { sessionId, toolName, args } = await request.json<ExecuteRequest>();

    // Update history
    await this.stateManager.addToHistory(sessionId, "user", `Tool: ${toolName}(${JSON.stringify(args)})`);

    try {
      const result = await executeTool(toolName, args, this.env);
      await this.stateManager.addToHistory(sessionId, "assistant", `Result: ${JSON.stringify(result)}`);
      return Response.json({ success: true, result });
    } catch (err) {
      const error = err instanceof Error ? err.message : "Unknown error";
      await this.stateManager.addToHistory(sessionId, "assistant", `Error: ${error}`);
      return Response.json({ success: false, error }, { status: 500 });
    }
  }
}
