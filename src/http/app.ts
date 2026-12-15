import Fastify, { type FastifyInstance } from 'fastify';
import type { Config } from '../config.ts';
import type { ItemService } from '../core/items.ts';
import { problem } from './problem.ts';
import { itemRoutes } from './routes/items.ts';

export interface AppDependencies {
  config: Config;
  items: ItemService;
  /** Throws when a dependency (such as the database) can't serve traffic. */
  checkReady?: () => Promise<void>;
}

/** Builds the HTTP app without listening, so tests can call it with `app.inject()`. */
export function buildApp({ config, items, checkReady }: AppDependencies): FastifyInstance {
  const app = Fastify({
    logger: config.NODE_ENV === 'test' ? false : { level: config.LOG_LEVEL },
  });

  app.setErrorHandler((error: { statusCode?: number; message: string }, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return problem(
      reply,
      status,
      status >= 500 ? 'Internal error' : 'Bad request',
      status >= 500 ? undefined : error.message,
    );
  });
  app.setNotFoundHandler((request, reply) =>
    problem(reply, 404, 'Not found', `No route for ${request.method} ${request.url}.`),
  );

  app.get('/health/live', () => ({ status: 'ok' }));
  app.get('/health/ready', async (request, reply) => {
    try {
      await checkReady?.();
      return { status: 'ok' };
    } catch (error) {
      request.log.warn({ err: error }, 'not ready');
      return problem(reply, 503, 'Not ready');
    }
  });

  void app.register(itemRoutes, { prefix: '/api/items', items });
  return app;
}
