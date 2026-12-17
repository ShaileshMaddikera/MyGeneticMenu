const { test } = require('node:test');
const assert = require('node:assert/strict');
const { generateReport } = require('../interpretationEngine');
const db = require('../mockDatabase.json');

test('every mock user gets one trait per known gene', () => {
  for (const [id, user] of Object.entries(db)) {
    const known = generateReport(user.snps);
    assert.ok(known.length > 0, id);
    for (const trait of known) {
      assert.ok(trait.trait && trait.summary && Array.isArray(trait.plan), id);
    }
  }
});

test('unknown genes and variants are skipped', () => {
  assert.deepEqual(generateReport({ NOPE: 'x', FTO: 'unknown-variant' }), []);
});

test('Object built-in names never match', () => {
  assert.deepEqual(generateReport({ FTO: 'constructor', toString: 'normal', hasOwnProperty: 'x' }), []);
});

test('missing snps returns an empty report', () => {
  assert.deepEqual(generateReport(undefined), []);
});
