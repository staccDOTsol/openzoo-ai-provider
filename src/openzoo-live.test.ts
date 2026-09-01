import { describe, expect, it } from 'vitest';
import { DEFAULT_BASE_URL } from './index';

/**
 * Live smoke test against the free, unauthenticated models endpoint only.
 * No completions are requested. Skip with OPENZOO_SKIP_LIVE=1.
 */
describe.skipIf(process.env.OPENZOO_SKIP_LIVE === '1')(
  'live: OpenZoo hosted API',
  () => {
    it('lists models at /v1/models (free endpoint, no key required)', async () => {
      const res = await fetch(`${DEFAULT_BASE_URL}/models`, {
        headers: { Authorization: 'Bearer sk-openzoo' },
      });

      expect(res.ok).toBe(true);

      const body = (await res.json()) as {
        object?: string;
        data?: Array<{ id: string }>;
      };

      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data!.length).toBeGreaterThan(0);
      expect(typeof body.data![0].id).toBe('string');
    }, 30_000);
  },
);
