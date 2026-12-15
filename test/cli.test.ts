import { describe, expect, it } from 'vitest';
import { run } from '../src/cli/main.ts';

function capture() {
  const out: string[] = [];
  const err: string[] = [];
  return { out, err, io: { out: (l: string) => out.push(l), err: (l: string) => err.push(l) } };
}

describe('cli', () => {
  it('prints help by default', async () => {
    const { out, io } = capture();
    expect(await run([], {}, io)).toBe(0);
    expect(out.join('\n')).toContain('Commands:');
  });

  it('prints the config with passwords redacted', async () => {
    const { out, io } = capture();
    const code = await run(['config'], { DATABASE_URL: 'postgres://app:s3cret@db/app' }, io);

    expect(code).toBe(0);
    expect(out.join('\n')).toContain('postgres://app:***@db/app');
    expect(out.join('\n')).not.toContain('s3cret');
  });

  it('refuses to migrate without a database', async () => {
    const { err, io } = capture();
    expect(await run(['migrate'], {}, io)).toBe(1);
    expect(err.join('\n')).toContain('DATABASE_URL is not set');
  });

  it('reports invalid configuration and unknown commands with exit code 1', async () => {
    const bad = capture();
    expect(await run(['config'], { PORT: 'eighty' }, bad.io)).toBe(1);
    expect(bad.err.join('\n')).toContain('PORT');

    const unknown = capture();
    expect(await run(['explode'], {}, unknown.io)).toBe(1);
    expect(unknown.err.join('\n')).toContain('Unknown command: explode');
  });
});
