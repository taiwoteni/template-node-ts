import { type Generated, Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';

/** Table types for Kysely. Keep in step with the SQL files in migrations/. */
export interface Database {
  items: {
    id: Generated<string>;
    name: string;
    created_at: Generated<Date>;
  };
}

export function createDatabase(url: string): Kysely<Database> {
  return new Kysely<Database>({
    dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: url, max: 10 }) }),
  });
}
