import { parseArgs } from 'node:util';
import { ConfigError, loadConfig, redact } from '../config.ts';
import { createDatabase } from '../db/database.ts';
import { migrate } from '../db/migrate.ts';

const HELP = `Usage: pnpm cli <command>

Commands:
  migrate   Apply pending SQL migrations (needs DATABASE_URL)
  config    Print the parsed configuration, passwords redacted
  help      Show this message`;

export interface Io {
  out: (line: string) => void;
  err: (line: string) => void;
}

const consoleIo: Io = {
  out: (line) => process.stdout.write(`${line}\n`),
  err: (line) => process.stderr.write(`${line}\n`),
};

/** Runs one command and returns the process exit code. Kept free of process.exit so it can be tested. */
export async function run(
  argv: string[],
  env: NodeJS.ProcessEnv = process.env,
  io: Io = consoleIo,
): Promise<number> {
  const { positionals } = parseArgs({ args: argv, allowPositionals: true, strict: true });
  const [command = 'help'] = positionals;

  try {
    switch (command) {
      case 'help':
        io.out(HELP);
        return 0;
      case 'config':
        io.out(JSON.stringify(redact(loadConfig(env)), null, 2));
        return 0;
      case 'migrate': {
        const { DATABASE_URL } = loadConfig(env);
        if (DATABASE_URL === undefined) {
          io.err('DATABASE_URL is not set; nothing to migrate.');
          return 1;
        }
        const db = createDatabase(DATABASE_URL);
        try {
          const applied = await migrate(db);
          io.out(applied.length ? `Applied: ${applied.join(', ')}` : 'Already up to date.');
        } finally {
          await db.destroy();
        }
        return 0;
      }
      default:
        io.err(`Unknown command: ${command}\n\n${HELP}`);
        return 1;
    }
  } catch (error) {
    if (error instanceof ConfigError) {
      io.err(error.message);
      return 1;
    }
    throw error;
  }
}

if (import.meta.main) {
  process.exitCode = await run(process.argv.slice(2));
}
