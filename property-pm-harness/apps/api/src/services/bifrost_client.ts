import type { AppEnv } from "../lib/env";

/**
 * Bifrost API Client with retry, circuit breaker, and mock mode
 * R-05: Typed client with resilience patterns
 */
export interface BifrostConfig {
  baseUrl: string;
  apiKey: string;
  timeout?: number;
  maxRetries?: number;
  mockMode?: boolean;
}

export interface BifrostRequest<T> {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  body?: T;
  headers?: Record<string, string>;
}

export interface BifrostResponse<T> {
  data: T;
  status: number;
  headers: Record<string, string>;
}

// Circuit breaker states
enum CircuitState {
  CLOSED = "closed",
  OPEN = "open",
  HALF_OPEN = "half_open",
}

export class BifrostClient {
  private config: BifrostConfig;
  private circuitState: CircuitState = CircuitState.CLOSED;
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly failureThreshold = 5;
  private readonly resetTimeout = 30000; // 30 seconds

  constructor(config: BifrostConfig) {
    this.config = {
      timeout: 10000,
      maxRetries: 3,
      mockMode: false,
      ...config,
    };
  }

  /**
   * Enable mock mode for testing (no external calls)
   */
  setMockMode(enabled: boolean): void {
    this.config.mockMode = enabled;
  }

  /**
   * Execute request with retry and circuit breaker
   */
  async request<T, R>(req: BifrostRequest<T>): Promise<BifrostResponse<R>> {
    if (this.config.mockMode) {
      return this.mockResponse(req);
    }

    // Check circuit breaker
    if (this.circuitState === CircuitState.OPEN) {
      if (Date.now() - this.lastFailureTime > this.resetTimeout) {
        this.circuitState = CircuitState.HALF_OPEN;
      } else {
        throw new Error("Circuit breaker is OPEN");
      }
    }

    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= (this.config.maxRetries || 3); attempt++) {
      try {
        const response = await this.doRequest<T, R>(req);
        
        // Success - reset circuit breaker
        if (this.circuitState === CircuitState.HALF_OPEN) {
          this.circuitState = CircuitState.CLOSED;
        }
        this.failureCount = 0;
        return response;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        
        // Increment failure count
        this.failureCount++;
        this.lastFailureTime = Date.now();
        
        if (this.failureCount >= this.failureThreshold) {
          this.circuitState = CircuitState.OPEN;
        }
        
        // Wait before retry (exponential backoff)
        if (attempt < (this.config.maxRetries || 3)) {
          await new Promise(r => setTimeout(r, Math.min(1000 * 2 ** attempt, 10000)));
        }
      }
    }

    throw lastError || new Error("Request failed after retries");
  }

  private async doRequest<T, R>(req: BifrostRequest<T>): Promise<BifrostResponse<R>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(`${this.config.baseUrl}${req.path}`, {
        method: req.method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.config.apiKey}`,
          ...req.headers,
        },
        body: req.body ? JSON.stringify(req.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json().catch(() => null);
      
      if (!response.ok) {
        const msg = data && typeof data === "object" && "message" in data 
          ? String(data.message) 
          : response.statusText;
        throw new Error(`HTTP ${response.status}: ${msg}`);
      }

      return {
        data: data as R,
        status: response.status,
        headers: Object.fromEntries(response.headers.entries()),
      };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error("Request timeout");
      }
      throw err;
    }
  }

  private mockResponse<T>(req: BifrostRequest<T>): BifrostResponse<any> {
    // Mock responses for testing
    const mockData: Record<string, any> = {
      "/properties": { properties: [] },
      "/tenants": { tenants: [] },
      "/vendors": { vendors: [] },
      "/dispatches": { dispatches: [] },
    };

    return {
      data: mockData[req.path] || { success: true, mock: true },
      status: 200,
      headers: { "content-type": "application/json" },
    };
  }

  // Convenience methods
  async get<R>(path: string, headers?: Record<string, string>): Promise<BifrostResponse<R>> {
    return this.request({ method: "GET", path, headers });
  }

  async post<T, R>(path: string, body: T, headers?: Record<string, string>): Promise<BifrostResponse<R>> {
    return this.request({ method: "POST", path, body, headers });
  }

  async put<T, R>(path: string, body: T, headers?: Record<string, string>): Promise<BifrostResponse<R>> {
    return this.request({ method: "PUT", path, body, headers });
  }

  async patch<T, R>(path: string, body: T, headers?: Record<string, string>): Promise<BifrostResponse<R>> {
    return this.request({ method: "PATCH", path, body, headers });
  }

  async delete<R>(path: string, headers?: Record<string, string>): Promise<BifrostResponse<R>> {
    return this.request({ method: "DELETE", path, headers });
  }

  /**
   * Get circuit breaker status
   */
  getCircuitStatus(): { state: CircuitState; failureCount: number } {
    return { state: this.circuitState, failureCount: this.failureCount };
  }
}

/**
 * Create Bifrost client from environment
 */
export function createBifrostClient(env: AppEnv["Bindings"]): BifrostClient {
  return new BifrostClient({
    baseUrl: env.BIFROST_API_URL,
    apiKey: env.BIFROST_API_KEY,
    mockMode: env.ENVIRONMENT === "development",
  });
}
