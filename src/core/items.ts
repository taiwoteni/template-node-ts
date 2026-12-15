import { z } from 'zod';

// Sample domain. The core has no framework or database imports: it talks to storage through ItemStore,
// so it can be tested with the in-memory store and reused by the HTTP server and the CLI alike.

export interface Item {
  id: string;
  name: string;
  createdAt: Date;
}

export interface ItemStore {
  add(name: string): Promise<Item>;
  get(id: string): Promise<Item | undefined>;
  list(): Promise<Item[]>;
}

export const newItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'name must not be blank')
    .max(200)
    .transform((name) => name.replace(/\s+/g, ' ')),
});

export type NewItem = z.infer<typeof newItemSchema>;

export class ItemService {
  readonly #store: ItemStore;

  constructor(store: ItemStore) {
    this.#store = store;
  }

  create(input: NewItem): Promise<Item> {
    return this.#store.add(input.name);
  }

  get(id: string): Promise<Item | undefined> {
    return this.#store.get(id);
  }

  list(): Promise<Item[]> {
    return this.#store.list();
  }
}
