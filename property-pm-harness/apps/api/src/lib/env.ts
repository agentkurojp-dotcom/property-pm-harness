import type { D1Database, KVNamespace, R2Bucket, DurableObjectNamespace, Workflow } from "@cloudflare/workers-types";

export interface Env {
  DB: D1Database;
  SESSION_KV: KVNamespace;
  CACHE_KV: KVNamespace;
  DOCUMENTS_BUCKET: R2Bucket;
  AGENT_RUNTIME: DurableObjectNamespace;
  WORKFLOW_RUNTIME: DurableObjectNamespace;
  WORKFLOWS: Workflow;
  ENVIRONMENT: string;
  BIFROST_API_URL: string;
  BIFROST_API_KEY: string;
  BETTER_AUTH_ISSUER?: string;
}

export interface AppEnv extends Env {
  Bindings: Env;
  Variables: {
    user?: { id: string; email: string; role: string };
    requestId: string;
  };
}