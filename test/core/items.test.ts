import { describe, expect, it } from 'vitest';
import { ItemService, newItemSchema } from '../../src/core/items.ts';
import { MemoryItemStore } from '../../src/core/memory-store.ts';

describe('newItemSchema', () => {
  it('trims and collapses whitespace', () => {
    expect(newItemSchema.parse({ name: '  first   item ' })).toEqual({ name: 'first item' });
  });

  it.each([{}, { name: '' }, { name: '   ' }, { name: 'x'.repeat(201) }, { name: 42 }])(
    'rejects %j',
    (input) => {
      expect(newItemSchema.safeParse(input).success).toBe(false);
    },
  );
});

describe('ItemService', () => {
  it('creates, finds and lists items', async () => {
    const items = new ItemService(new MemoryItemStore());

    const first = await items.create({ name: 'first' });
    await items.create({ name: 'second' });

    expect(await items.get(first.id)).toEqual(first);
    expect((await items.list()).map((item) => item.name)).toEqual(['first', 'second']);
  });

  it('returns undefined for an unknown id', async () => {
    expect(await new ItemService(new MemoryItemStore()).get('missing')).toBeUndefined();
  });
});
