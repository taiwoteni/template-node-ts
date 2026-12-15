import type { Kysely, Selectable } from 'kysely';
import type { Item, ItemStore } from '../core/items.ts';
import type { Database } from './database.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class KyselyItemStore implements ItemStore {
  readonly #db: Kysely<Database>;

  constructor(db: Kysely<Database>) {
    this.#db = db;
  }

  async add(name: string): Promise<Item> {
    const row = await this.#db
      .insertInto('items')
      .values({ name })
      .returningAll()
      .executeTakeFirstOrThrow();
    return toItem(row);
  }

  async get(id: string): Promise<Item | undefined> {
    // Not a UUID can't match, and would make PostgreSQL raise a cast error.
    if (!UUID.test(id)) return undefined;
    const row = await this.#db
      .selectFrom('items')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    return row && toItem(row);
  }

  async list(): Promise<Item[]> {
    const rows = await this.#db.selectFrom('items').selectAll().orderBy('created_at').execute();
    return rows.map(toItem);
  }
}

function toItem(row: Selectable<Database['items']>): Item {
  return { id: row.id, name: row.name, createdAt: row.created_at };
}
