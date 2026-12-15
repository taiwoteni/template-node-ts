import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig, redact } from '../src/config.ts';

describe('loadConfig', () => {
  it('applies defaults to an empty environment', () => {
    expect(loadConfig({})).toEqual({
      NODE_ENV: 'development',
      HOST: '0.0.0.0',
      PORT: 3000,
      LOG_LEVEL: 'info',
    });
  });

  it('coerces the port and treats empty optional URLs as unset', () => {
    const config = loadConfig({ PORT: '8080', DATABASE_URL: '', REDIS_URL: '' });
    expect(config.PORT).toBe(8080);
    expect(config.DATABASE_URL).toBeUndefined();
    expect(config.REDIS_URL).toBeUndefined();
  });

  it('lists every problem at once', () => {
    const load = () =>
      loadConfig({ PORT: 'eighty', LOG_LEVEL: 'loud', DATABASE_URL: 'mysql://db/app' });
    expect(load).toThrow(ConfigError);
    expect(load).toThrow(/PORT[\s\S]*LOG_LEVEL[\s\S]*DATABASE_URL/);
  });
});

describe('redact', () => {
  it('hides passwords in URLs and keeps everything else', () => {
    const config = loadConfig({
      DATABASE_URL: 'postgres://app:s3cret@db:5432/app',
      REDIS_URL: 'redis://cache:6379',
    });
    expect(redact(config)).toMatchObject({
      DATABASE_URL: 'postgres://app:***@db:5432/app',
      REDIS_URL: 'redis://cache:6379',
      PORT: 3000,
    });
  });
});
