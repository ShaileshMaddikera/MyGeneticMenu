const test = require('node:test');
const assert = require('node:assert/strict');
const { createResponseCache, localDay } = require('../lib/responseCache');

test('second request with the same key is served without a new call', async () => {
  const cache = createResponseCache();
  let calls = 0;
  const key = cache.keyFor('highlights', 'model', '- Lactose: intolerant');
  const a = await cache.getOrCompute(key, async () => ++calls);
  const b = await cache.getOrCompute(key, async () => ++calls);
  assert.deepEqual([a, b], [{ value: 1, cached: false }, { value: 1, cached: true }]);
  assert.equal(calls, 1);
});

test('concurrent identical requests share one call', async () => {
  const cache = createResponseCache();
  let calls = 0;
  let release;
  const gate = new Promise((r) => { release = r; });
  const compute = async () => { calls++; await gate; return 'recipe'; };
  const p1 = cache.getOrCompute('k', compute);
  const p2 = cache.getOrCompute('k', compute);
  release();
  assert.equal((await p1).value, 'recipe');
  assert.equal((await p2).value, 'recipe');
  assert.equal(calls, 1);
});

test('failures are not cached', async () => {
  const cache = createResponseCache();
  await assert.rejects(cache.getOrCompute('k', async () => { throw new SyntaxError('bad json'); }), SyntaxError);
  assert.equal((await cache.getOrCompute('k', async () => 'ok')).value, 'ok');
});

test('entries expire after the TTL', async () => {
  let t = 0;
  const cache = createResponseCache({ ttlMs: 100, now: () => t });
  await cache.getOrCompute('k', async () => 'old');
  t = 101;
  assert.deepEqual(await cache.getOrCompute('k', async () => 'new'), { value: 'new', cached: false });
});

test('cache size is capped', async () => {
  const cache = createResponseCache({ maxEntries: 2 });
  for (const k of ['a', 'b', 'c']) await cache.getOrCompute(k, async () => k);
  assert.equal(cache.size(), 2);
});

test('keys differ when any part differs, and the day rolls over at local midnight', () => {
  const cache = createResponseCache();
  assert.notEqual(cache.keyFor('recipe', '2026-12-17', 'm', 's'), cache.keyFor('recipe', '2026-12-18', 'm', 's'));
  assert.notEqual(cache.keyFor('a', 'bc'), cache.keyFor('ab', 'c'));
  assert.equal(localDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(localDay(new Date(2026, 0, 6, 0, 0)), '2026-01-06');
});
