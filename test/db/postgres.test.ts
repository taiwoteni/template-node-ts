import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { type Kysely, sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { run } from '../../src/cli/main.ts';
import { createDatabase, type Database } from '../../src/db/database.ts';
import { KyselyItemStore } from '../../src/db/item-store.ts';
import { migrate } from '../../src/db/migrate.ts';

// A real PostgreSQL, same version as docker-compose.yml. Needs Docker.
describe('PostgreSQL', () => {
  let container: StartedPostgreSqlContainer;
  let db: Kysely<Database>;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:18.7-alpine').start();
    db = createDatabase(container.getConnectionUri());
  });

  afterAll(async () => {
    await db.destroy();
    await container.stop();
  });

  it('applies migrations once, even when several instances race', async () => {
    const results = await Promise.all([migrate(db), migrate(db), migrate(db)]);

    expect(results.flat()).toEqual(['001_create_items.sql']);
    expect(await migrate(db)).toEqual([]);
    const tables = await sql<{ name: string }>`
      select table_name as name from information_schema.tables where table_schema = 'public'
    `.execute(db);
    expect(tables.rows.map((row) => row.name)).toEqual(
      expect.arrayContaining(['items', 'schema_migrations']),
    );
  });

  it('stores, finds and lists items', async () => {
    const store = new KyselyItemStore(db);

    const first = await store.add('first');
    await store.add('second');

    expect(first.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.createdAt).toBeInstanceOf(Date);
    expect(await store.get(first.id)).toEqual(first);
    expect(await store.get('not-a-uuid')).toBeUndefined();
    expect(await store.get('00000000-0000-0000-0000-000000000000')).toBeUndefined();
    expect((await store.list()).map((item) => item.name)).toEqual(
      expect.arrayContaining(['first', 'second']),
    );
  });

  it('migrates from the CLI', async () => {
    const out: string[] = [];
    const code = await run(
      ['migrate'],
      { DATABASE_URL: container.getConnectionUri() },
      { out: (line) => out.push(line), err: (line) => out.push(line) },
    );

    expect(code).toBe(0);
    expect(out).toEqual(['Already up to date.']);
  });
});
