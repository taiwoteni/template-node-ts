import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { ItemService } from '../../src/core/items.ts';
import { MemoryItemStore } from '../../src/core/memory-store.ts';
import { buildApp } from '../../src/http/app.ts';

// Route tests through app.inject(): the full Fastify pipeline, no network, no database.
describe('HTTP app', () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildApp({
      config: loadConfig({ NODE_ENV: 'test' }),
      items: new ItemService(new MemoryItemStore()),
    });
  });

  afterEach(() => app.close());

  it('reports liveness and readiness', async () => {
    expect((await app.inject('/health/live')).json()).toEqual({ status: 'ok' });
    expect((await app.inject('/health/ready')).statusCode).toBe(200);
  });

  it('reports not ready when a dependency fails', async () => {
    const failing = buildApp({
      config: loadConfig({ NODE_ENV: 'test' }),
      items: new ItemService(new MemoryItemStore()),
      checkReady: () => Promise.reject(new Error('database down')),
    });
    const response = await failing.inject('/health/ready');
    expect(response.statusCode).toBe(503);
    expect(response.headers['content-type']).toContain('application/problem+json');
    await failing.close();
  });

  it('creates an item and reads it back from its Location', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/api/items',
      payload: { name: '  first   item ' },
    });

    expect(created.statusCode).toBe(201);
    expect(created.json()).toMatchObject({ name: 'first item' });
    const location = created.headers.location;
    expect(location).toMatch(/^\/api\/items\//);

    const fetched = await app.inject(String(location));
    expect(fetched.statusCode).toBe(200);
    expect(fetched.json()).toMatchObject({ name: 'first item' });

    const list = await app.inject('/api/items');
    expect(list.json()).toHaveLength(1);
  });

  it('rejects an invalid item with a problem detail', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/items',
      payload: { name: ' ' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.json()).toMatchObject({
      title: 'Invalid request',
      issues: [{ path: ['name'] }],
    });
  });

  it('rejects malformed JSON with a problem detail', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/items',
      headers: { 'content-type': 'application/json' },
      payload: '{"name":',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ title: 'Bad request', status: 400 });
  });

  it('answers unknown items and routes with 404 problem details', async () => {
    const item = await app.inject('/api/items/does-not-exist');
    const route = await app.inject('/nowhere');

    expect(item.statusCode).toBe(404);
    expect(route.statusCode).toBe(404);
    expect(route.json()).toMatchObject({ title: 'Not found' });
  });
});
