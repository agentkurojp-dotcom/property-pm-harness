import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BifrostClient, createBifrostClient } from '../services/bifrost_client';

describe('BifrostClient', () => {
  let client: BifrostClient;

  beforeEach(() => {
    client = new BifrostClient({
      baseUrl: 'https://api.example.com',
      apiKey: 'test-key',
      mockMode: true,
    });
  });

  it('should create client with config', () => {
    expect(client).toBeInstanceOf(BifrostClient);
  });

  it('should enable mock mode', () => {
    client.setMockMode(true);
    // Mock mode is internal, test via behavior
  });

  it('should return mock response in mock mode', async () => {
    const response = await client.get('/properties');
    expect(response.status).toBe(200);
    expect(response.data).toHaveProperty('properties');
  });

  it('should handle POST requests in mock mode', async () => {
    const response = await client.post('/test', { data: 'test' });
    expect(response.status).toBe(200);
  });

  it('should track circuit breaker status', () => {
    const status = client.getCircuitStatus();
    expect(status).toHaveProperty('state');
    expect(status).toHaveProperty('failureCount');
    expect(status.state).toBe('closed');
  });

  it('createBifrostClient should create client from env', () => {
    const mockEnv = {
      BIFROST_API_URL: 'https://bifrost.example.com',
      BIFROST_API_KEY: 'env-key',
      ENVIRONMENT: 'development',
    };
    const client = createBifrostClient(mockEnv as any);
    expect(client).toBeInstanceOf(BifrostClient);
  });
});
