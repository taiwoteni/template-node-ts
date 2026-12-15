import { sql } from 'kysely';
import { loadConfig } from './config.ts';
import { ItemService } from './core/items.ts';
import { MemoryItemStore } from './core/memory-store.ts';
import { createDatabase } from './db/database.ts';
import { KyselyItemStore } from './db/item-store.ts';
import { migrate } from './db/migrate.ts';
import { buildApp } from './http/app.ts';

const config = loadConfig();
const db = config.DATABASE_URL === undefined ? undefined : createDatabase(config.DATABASE_URL);
if (db) await migrate(db);

const app = buildApp({
  config,
  items: new ItemService(db ? new KyselyItemStore(db) : new MemoryItemStore()),
  ...(db && {
    checkReady: async () => {
      await sql`select 1`.execute(db);
    },
  }),
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.log.info({ signal }, 'shutting down');
    void app
      .close()
      .then(() => db?.destroy())
      .finally(() => process.exit(0));
  });
}

await app.listen({ host: config.HOST, port: config.PORT });
app.log.info({ storage: db ? 'postgres' : 'memory' }, 'ready');
