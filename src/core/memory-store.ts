import { randomUUID } from 'node:crypto';
import type { Item, ItemStore } from './items.ts';

/** Used when no DATABASE_URL is set, and in unit tests. Data lives only as long as the process. */
export class MemoryItemStore implements ItemStore {
  readonly #items = new Map<string, Item>();

  add(name: string): Promise<Item> {
    const item: Item = { id: randomUUID(), name, createdAt: new Date() };
    this.#items.set(item.id, item);
    return Promise.resolve(item);
  }

  get(id: string): Promise<Item | undefined> {
    return Promise.resolve(this.#items.get(id));
  }

  list(): Promise<Item[]> {
    return Promise.resolve([...this.#items.values()]);
  }
}
