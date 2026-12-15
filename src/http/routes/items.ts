import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { type ItemService, newItemSchema } from '../../core/items.ts';
import { problem } from '../problem.ts';

export const itemRoutes: FastifyPluginAsync<{ items: ItemService }> = (app, { items }) => {
  app.get('/', () => items.list());

  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const item = await items.get(request.params.id);
    return item ?? problem(reply, 404, 'Not found', `Item ${request.params.id} does not exist.`);
  });

  app.post('/', async (request, reply) => {
    const parsed = newItemSchema.safeParse(request.body);
    if (!parsed.success) {
      return problem(reply, 400, 'Invalid request', z.prettifyError(parsed.error), {
        issues: parsed.error.issues.map(({ path, message }) => ({ path, message })),
      });
    }
    const item = await items.create(parsed.data);
    return reply.status(201).header('location', `/api/items/${item.id}`).send(item);
  });

  return Promise.resolve();
};
